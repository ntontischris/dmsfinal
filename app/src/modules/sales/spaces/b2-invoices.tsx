import Link from "next/link";
import { cache } from "react";

import {
  INVOICE_STATUS_LABELS,
  getInvoices,
  type InvoiceItem,
} from "@/modules/finance";
import { hrefOf } from "@/spaces/data/screens";
import { Badge, ErrorNotice, fmtDate, fmtMoney } from "@/spaces/screens/shared";

import { BoxLinks, Line, Lines } from "./b2-box";
import type { LedgerEntry } from "./b2-load";

// Τα Τιμολόγια του Πελάτη (όπως η καρτέλα «Τιμολόγια» του παλιού DMS), νεότερο πρώτο. Η ανάγνωση της ομάδας δεν
// φιλτράρει ανά Πελάτη· κρατάμε του Πελάτη εδώ (λίγοι Πελάτες). Μία φορά ανά σελίδα: τα θέλουν και τα νούμερα.
export const loadClientInvoices = cache(
  async (clientId: string): Promise<InvoiceItem[] | null> => {
    const result = await getInvoices("all");
    if (!result.ok) return null;
    return result.data.items
      .filter((item) => item.clientId === clientId)
      .sort((x, y) => y.issueDate.localeCompare(x.issueDate));
  },
);

const subOf = (item: InvoiceItem): string =>
  [
    `έκδοση ${fmtDate(item.issueDate)}`,
    item.dueDate ? `λήξη ${fmtDate(item.dueDate)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

function InvoiceLine({ item }: { item: InvoiceItem }) {
  const isCredit = item.kind === "credit";
  return (
    <Line
      mark="€"
      isUrgent={item.status === "overdue"}
      isFaded={item.status === "paid"}
      tag={
        <Badge tone={item.status === "overdue" ? "attention" : undefined}>
          {INVOICE_STATUS_LABELS[item.status]}
        </Badge>
      }
      title={`${isCredit ? "Πιστωτικό" : "Τιμολόγιο"} ${item.number}`}
      href={hrefOf("I8", { id: item.id })}
      sub={subOf(item)}
      amount={
        <>
          {fmtMoney(item.total)}
          {!isCredit && item.remaining > 0 && item.remaining < item.total && (
            <small>μένουν {fmtMoney(item.remaining)}</small>
          )}
        </>
      }
    />
  );
}

// Όποιος βλέπει μόνο την Καρτέλα του δικού του Πελάτη (όχι τα Οικονομικά) βλέπει τις κινήσεις της, νεότερη πρώτη.
export function LedgerEntryLines({
  entries,
}: {
  entries: readonly LedgerEntry[];
}) {
  if (entries.length === 0)
    return <p className="ml-empty">Καμία κίνηση στην Καρτέλα ακόμα.</p>;
  return (
    <Lines label="Κινήσεις Καρτέλας">
      {[...entries].reverse().map((entry, index) => (
        <Line
          key={`${entry.date}-${index}`}
          mark={entry.debit > 0 ? "+" : "−"}
          tag={fmtDate(entry.date)}
          title={entry.label}
          amount={
            <>
              {entry.debit > 0
                ? `+${fmtMoney(entry.debit)}`
                : `−${fmtMoney(entry.credit)}`}
              <small>υπόλοιπο {fmtMoney(entry.running)}</small>
            </>
          }
        />
      ))}
    </Lines>
  );
}

export async function InvoicesSection({ clientId }: { clientId: string }) {
  const items = await loadClientInvoices(clientId);
  return (
    <>
      {items === null ? (
        <ErrorNotice what="τα Τιμολόγια του Πελάτη" />
      ) : items.length === 0 ? (
        <p className="ml-empty">Κανένα Τιμολόγιο ακόμα.</p>
      ) : (
        <Lines label="Τιμολόγια">
          {items.map((item) => (
            <InvoiceLine key={item.id} item={item} />
          ))}
        </Lines>
      )}
      <BoxLinks>
        <Link href={hrefOf("I3", { client: clientId })}>+ Νέο Τιμολόγιο</Link>
        <Link href={hrefOf("I5", { client: clientId })}>
          Καρτέλα Πελάτη (χρεώσεις και πληρωμές)
        </Link>
      </BoxLinks>
    </>
  );
}
