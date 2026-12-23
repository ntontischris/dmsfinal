import { describe, expect, it } from "vitest";

import type { AgreementRow } from "@/modules/agreements";

import {
  overviewCards,
  productionsCard,
  type CardsInput,
} from "./b2-facts";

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

const input = (overrides: Partial<CardsInput> = {}): CardsInput => ({
  next: null,
  openOpportunities: 0,
  agreements: [agreement()],
  ledger: { balance: 0, overdue: 0, toInvoice: null },
  activities: [],
  reminders: [],
  today: TODAY,
  ...overrides,
});

const factOf = (label: string, overrides: Partial<CardsInput> = {}) =>
  overviewCards(input(overrides)).find((fact) => fact.label === label);

describe("overviewCards", () => {
  it("should show one card per category the user can see", () => {
    expect(overviewCards(input()).map((fact) => fact.label)).toEqual([
      "Ευκαιρίες",
      "Συμφωνία",
      "Χρωστά",
      "Επικοινωνία",
      "Υπενθυμίσεις",
    ]);
  });

  it("should hide agreement, money, comms and reminders without the right", () => {
    const labels = overviewCards(
      input({ agreements: null, ledger: null, activities: null, reminders: null }),
    ).map((fact) => fact.label);
    expect(labels).toEqual(["Ευκαιρίες"]);
  });

  it("should turn reminders red once the nearest one is due", () => {
    const due = factOf("Υπενθυμίσεις", {
      reminders: [
        { id: "r-2", remindOn: "2026-12-01", note: "Προσφορά" },
        { id: "r-1", remindOn: "2026-11-14", note: "Κλήση" },
      ],
    });
    expect(due?.value).toBe("2 ανοιχτές");
    expect(due?.hint).toBe("14/11/2026 · Κλήση");
    expect(due?.tone).toBe("late");
    expect(factOf("Υπενθυμίσεις")?.tone).toBe("empty");
  });

  it("should show the next filming on the productions card", () => {
    expect(productionsCard(2, "08/01/2027 10:00").hint).toBe(
      "Γύρισμα 08/01/2027 10:00",
    );
    expect(productionsCard(0, null).tone).toBe("empty");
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

  it("Ευκαιρίες: κόκκινο όταν το Επόμενο βήμα πέρασε", () => {
    const fact = factOf("Ευκαιρίες", {
      openOpportunities: 2,
      next: {
        opportunityId: "o-1",
        step: "Κλήση",
        due: "10/11/2026",
        title: "Ανανέωση",
        owner: "Άννα",
        isLate: true,
      },
    });
    expect(fact?.value).toBe("2 ανοιχτές");
    expect(fact?.hint).toBe("Επόμενο: Κλήση, 10/11/2026");
    expect(fact?.detail).toBe("Ανανέωση");
    expect(fact?.tone).toBe("late");
    expect(factOf("Ευκαιρίες")?.tone).toBe("empty");
  });
});
