import { describe, expect, it } from "vitest";

import { invoiceTotals, portalStateOf } from "./b2-numbers";

const invoice = (
  kind: "invoice" | "receipt" | "credit",
  total: number,
  paid: number,
) => ({ kind, total, paid });

describe("invoiceTotals", () => {
  it("should add invoices and receipts and what was paid on them", () => {
    expect(
      invoiceTotals([invoice("invoice", 1200, 1200), invoice("receipt", 300.1, 0)]),
    ).toEqual({ invoiced: 1500.1, paid: 1200 });
  });

  it("should take a credit note off what was invoiced", () => {
    expect(
      invoiceTotals([invoice("invoice", 1000, 400), invoice("credit", 200, 0)]),
    ).toEqual({ invoiced: 800, paid: 400 });
  });

  it("should be zero without invoices", () => {
    expect(invoiceTotals([])).toEqual({ invoiced: 0, paid: 0 });
  });
});

describe("portalStateOf", () => {
  it("should be active once the client has a user, whatever the invitations", () => {
    expect(portalStateOf(1, [{ status: "pending" }])).toBe("active");
  });

  it("should be invited while an invitation waits", () => {
    expect(portalStateOf(0, [{ status: "expired" }, { status: "pending" }])).toBe(
      "invited",
    );
  });

  it("should be none with no user and no waiting invitation, so the invite button shows", () => {
    expect(portalStateOf(0, [{ status: "expired" }, { status: "cancelled" }])).toBe(
      "none",
    );
    expect(portalStateOf(0, [])).toBe("none");
  });
});
