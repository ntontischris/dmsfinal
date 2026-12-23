import { describe, expect, it } from "vitest";

import type { AgreementRow } from "@/modules/agreements";

import { heroFacts, type FactsInput } from "./b2-facts";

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
  next: null,
  agreements: [agreement()],
  ledger: { balance: 0, overdue: 0, toInvoice: null },
  filming: null,
  today: TODAY,
  ...overrides,
});

const factOf = (label: string, overrides: Partial<FactsInput> = {}) =>
  heroFacts(input(overrides)).find((fact) => fact.label === label);

describe("heroFacts", () => {
  it("δείχνει τα τέσσερα κουτάκια όταν ο Χρήστης τα βλέπει όλα", () => {
    expect(heroFacts(input()).map((fact) => fact.label)).toEqual([
      "Επόμενο βήμα",
      "Συμφωνία",
      "Χρωστά",
      "Επόμενο γύρισμα",
    ]);
  });

  it("κρύβει Συμφωνία, Χρωστά και γύρισμα χωρίς δικαίωμα", () => {
    const labels = heroFacts(
      input({ agreements: null, ledger: null, filming: undefined }),
    ).map((fact) => fact.label);
    expect(labels).toEqual(["Επόμενο βήμα"]);
  });

  it("Χρωστά: κόκκινο μόνο με ληξιπρόθεσμα", () => {
    const late = factOf("Χρωστά", {
      ledger: { balance: 1026, overdue: 500, toInvoice: null },
    });
    expect(late?.tone).toBe("late");
    expect(late?.hint).toMatch(/^500.*ληξιπρόθεσμα$/);
    expect(
      factOf("Χρωστά", { ledger: { balance: 300, overdue: 0, toInvoice: null } })
        ?.tone,
    ).toBe("plain");
  });

  it("Χρωστά: δεν γράφει δύο φορές το ίδιο ποσό και λέει τι περιμένει τιμολόγηση", () => {
    const fact = factOf("Χρωστά", {
      ledger: { balance: 700, overdue: 700, toInvoice: 250 },
    });
    expect(fact?.hint).toMatch(/^όλα ληξιπρόθεσμα · 250.*προς τιμολόγηση$/);
    const nothing = factOf("Χρωστά", {
      ledger: { balance: 0, overdue: 0, toInvoice: 0 },
    });
    expect(nothing?.hint).toBe("");
    expect(nothing?.tone).toBe("empty");
  });

  it("Χρωστά: υπόλοιπο υπέρ του Πελάτη φαίνεται ως Πίστωση, όχι ως χρέος", () => {
    const fact = factOf("Χρωστά", {
      ledger: { balance: -200, overdue: 0, toInvoice: null },
    });
    expect(fact?.value).toMatch(/^Πίστωση 200/);
    expect(fact?.hint).toBe("");
    expect(fact?.tone).toBe("plain");
  });

  it("Συμφωνία: κίτρινο όταν λήγει μέσα σε 30 μέρες", () => {
    expect(factOf("Συμφωνία")?.tone).toBe("plain");
    const soon = factOf("Συμφωνία", {
      agreements: [agreement({ endOn: "2026-12-01" })],
    });
    expect(soon?.tone).toBe("soon");
    expect(soon?.hint).toBe("λήγει 01/12/2026 · σε 17 μέρες");
  });

  it("Επόμενο βήμα: κόκκινο όταν πέρασε", () => {
    const fact = factOf("Επόμενο βήμα", {
      next: {
        opportunityId: "o-1",
        step: "Κλήση",
        due: "10/11/2026",
        title: "Ανανέωση",
        owner: "Άννα",
        isLate: true,
      },
    });
    expect(fact?.value).toBe("Κλήση, 10/11/2026");
    expect(fact?.hint).toBe("Ανανέωση");
    expect(fact?.href).toBe("/app/pipeline/o-1");
    expect(fact?.tone).toBe("late");
  });
});
