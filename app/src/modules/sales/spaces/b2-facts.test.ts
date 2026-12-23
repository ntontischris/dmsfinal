import { describe, expect, it } from "vitest";

import type { AgreementRow } from "@/modules/agreements";

import { attentionItems, headerFacts, type FactsInput } from "./b2-facts";

const TODAY = "2026-11-14";

const agreement = (overrides: Partial<AgreementRow> = {}): AgreementRow => ({
  id: "a-1",
  opportunityId: "o-1",
  clientId: "c-1",
  clientName: "Κυψέλη Καφέ",
  title: "Social B",
  kind: "monthly",
  state: "active",
  path: "signed",
  revision: 1,
  managerId: "me",
  managerName: "Άννα",
  validUntil: "2026-10-30",
  startOn: "2026-10-01",
  endOn: "2027-03-31",
  signedAt: "2026-09-30T10:00:00Z",
  signatoryName: "Μαρία",
  total: 900,
  discountPercent: null,
  discountMonths: null,
  changeRequestsOpen: 0,
  linksOpened: 1,
  expiresInDays: null,
  isLowMargin: false,
  updatedAt: "2026-10-01T10:00:00Z",
  ...overrides,
});

const input = (overrides: Partial<FactsInput> = {}): FactsInput => ({
  clientId: "c-1",
  next: null,
  agreements: [agreement()],
  ledger: { balance: 0, overdue: 0, toInvoice: null },
  overdueInvoices: null,
  filming: null,
  today: TODAY,
  ...overrides,
});

const NEXT = {
  opportunityId: "o-1",
  step: "Κλήση",
  due: "10/11/2026",
  title: "Ανανέωση",
  owner: "Άννα",
  isLate: true,
};

const factOf = (label: string, overrides: Partial<FactsInput> = {}) =>
  headerFacts(input(overrides)).find((fact) => fact.label === label);

describe("headerFacts", () => {
  it("should show only what exists: no debt and no next step means no fact", () => {
    expect(headerFacts(input()).map((fact) => fact.label)).toEqual([
      "Συμφωνία",
    ]);
    expect(headerFacts(input({ agreements: null }))).toEqual([]);
  });

  it("should mark the debt red only when something is overdue", () => {
    const late = factOf("Χρωστά", {
      ledger: { balance: 1026, overdue: 500, toInvoice: null },
    });
    expect(late?.tone).toBe("late");
    expect(late?.value).toMatch(/^1\.026.*500.*ληξιπρόθεσμα$/);
    expect(
      factOf("Χρωστά", { ledger: { balance: 300, overdue: 0, toInvoice: null } })
        ?.tone,
    ).toBe("plain");
  });

  it("should show a balance in the client's favour as credit, not debt", () => {
    const ledger = { balance: -200, overdue: 0, toInvoice: null };
    expect(factOf("Χρωστά", { ledger })).toBeUndefined();
    expect(factOf("Πίστωση", { ledger })?.value).toMatch(/^200/);
  });

  it("should turn the agreement yellow within 30 days of its end", () => {
    expect(factOf("Συμφωνία")?.tone).toBe("plain");
    const soon = factOf("Συμφωνία", {
      agreements: [agreement({ endOn: "2026-12-01" })],
    });
    expect(soon?.tone).toBe("soon");
    expect(soon?.value).toMatch(/ως 01\/12\/2026$/);
  });

  it("should mark the next step red when it is late", () => {
    const fact = factOf("Επόμενο", { next: NEXT });
    expect(fact?.value).toBe("Κλήση, 10/11/2026");
    expect(fact?.tone).toBe("late");
  });
});

describe("attentionItems", () => {
  it("should say nothing when nothing needs attention", () => {
    expect(attentionItems(input())).toEqual([]);
  });

  it("should list overdue invoices first, then next step, ending agreement and filming", () => {
    const items = attentionItems(
      input({
        next: NEXT,
        agreements: [agreement({ endOn: "2026-12-01" })],
        overdueInvoices: [
          { id: "i-1", number: "0142", remaining: 1026, dueDate: "2026-10-30" },
        ],
        filming: "08/01/2027 10:00",
      }),
    );
    expect(items.map((item) => item.key)).toEqual([
      "invoice-i-1",
      "next",
      "ending",
      "filming",
    ]);
    expect(items[0]?.tone).toBe("late");
    expect(items[1]?.href).toBe("/app/pipeline/o-1");
    expect(items[2]?.tone).toBe("soon");
  });
});
