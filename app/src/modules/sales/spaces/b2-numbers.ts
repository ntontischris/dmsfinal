import type { InvoiceItem } from "@/modules/finance";

// Τα νούμερα της Επισκόπησης (όπως στο παλιό DMS) και η κατάσταση του Πελάτη στο portal.

export interface InvoiceTotals {
  invoiced: number;
  paid: number;
}

const cents = (value: number): number => Math.round(value * 100) / 100;

// Τιμολογήθηκαν = Τιμολόγια και Αποδείξεις μείον τα Πιστωτικά· Πληρώθηκαν = ό,τι εξοφλήθηκε πάνω τους.
export const invoiceTotals = (
  items: readonly Pick<InvoiceItem, "kind" | "total" | "paid">[],
): InvoiceTotals => {
  const totals = items.reduce(
    (sum, item) =>
      item.kind === "credit"
        ? { ...sum, invoiced: sum.invoiced - item.total }
        : { invoiced: sum.invoiced + item.total, paid: sum.paid + item.paid },
    { invoiced: 0, paid: 0 },
  );
  return { invoiced: cents(totals.invoiced), paid: cents(totals.paid) };
};

// active = έχει μπει ήδη (υπάρχει Χρήστης πελάτη)· invited = πρόσκληση σε αναμονή· none = κανείς ακόμα.
export type PortalState = "active" | "invited" | "none";

export const portalStateOf = (
  userCount: number,
  invitations: readonly { status: string }[],
): PortalState => {
  if (userCount > 0) return "active";
  return invitations.some((invitation) => invitation.status === "pending")
    ? "invited"
    : "none";
};
