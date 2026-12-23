import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { SpacesClientUsers } from "@/modules/access";
import { SpacesGdprClientSection } from "@/modules/gdpr";
import { hrefOf } from "@/spaces/data/screens";
import { fmtDate, fmtMoney } from "@/spaces/screens/shared";

import { BoxLinks, Fold, Line, Lines, Sub } from "./b2-box";
import type { ClientPageCtx } from "./b2-context";
import type { LedgerEntry } from "./b2-load";
import { Details, Overview } from "./b2-overview";
import { CLIENT_TAB_LABELS, type ClientTab } from "./b2-page-model";
import { AgreementLines, OpportunityLines } from "./b2-sections";
import { ProductionsSection } from "./b2-productions";
import { ClientTabsSwitch } from "./b2-tabs-switch";

// Η Σελίδα Πελάτη κάτω από την κεφαλίδα: πέντε καρτέλες (Σήμερα, Πωλήσεις, Παραγωγές, Χρήματα, Στοιχεία). Η αλλαγή καρτέλας δεν ξαναφορτώνει τη σελίδα· ο σύνδεσμος ?tab= μένει για ανανέωση.

interface TabProps {
  ctx: ClientPageCtx;
}

function People({ ctx }: TabProps) {
  const hasUsers = ctx.allowed.includes("users");
  if (!hasUsers && !ctx.d.isOwner) return null;
  return (
    <Sub id="b2-people" title="Άνθρωποι">
      {hasUsers && (
        <SpacesClientUsers
          clientId={ctx.client.id}
          clientName={ctx.client.name}
          viewer={ctx.viewer}
        />
      )}
      {ctx.d.isOwner && <SpacesGdprClientSection clientId={ctx.client.id} />}
    </Sub>
  );
}

// «Πωλήσεις»: οι Ευκαιρίες (ανοιχτές πάνω, κλειστές μαζεμένες) και οι Συμφωνίες, η ίδια ιστορία πώλησης.
function SalesTab({ ctx }: TabProps) {
  const { rows, openRows } = ctx.d;
  const closed = rows.filter((row) => !openRows.includes(row));
  return (
    <>
      <Sub id="b2-opportunities" title="Ευκαιρίες">
        {/* «Νέα Ευκαιρία» είναι στην κεφαλίδα της σελίδας. */}
        {rows.length === 0 && (
          <p className="muted">Καμία Ευκαιρία για αυτόν τον Πελάτη.</p>
        )}
        {openRows.length > 0 && <OpportunityLines rows={openRows} />}
        <Fold
          label="Κλειστές"
          count={closed.length}
          isOpen={openRows.length === 0}
        >
          <OpportunityLines rows={closed} />
        </Fold>
        <BoxLinks>
          <Link href={hrefOf("B3")}>Όλο το Pipeline</Link>
        </BoxLinks>
      </Sub>
      {ctx.data.agreements !== null && (
        <Sub id="b2-agreements" title="Συμφωνίες">
          <AgreementLines
            agreements={ctx.data.agreements}
            clientName={ctx.client.name}
          />
          <BoxLinks>
            <Link href={hrefOf("D1")}>Όλες οι Συμφωνίες</Link>
          </BoxLinks>
        </Sub>
      )}
    </>
  );
}

function ProductionsTab({ ctx }: TabProps) {
  return (
    <Sub id="b2-productions">
      <Suspense fallback={<p className="ml-empty">Φορτώνουν…</p>}>
        <ProductionsSection
          clientId={ctx.client.id}
          clientName={ctx.client.name}
        />
      </Suspense>
    </Sub>
  );
}

// Τα ληξιπρόθεσμα μπαίνουν πρώτα, ως γραμμές με την κόκκινη τελεία.
function OverdueInvoices({ ctx }: { ctx: ClientPageCtx }) {
  const items = ctx.data.overdueInvoices ?? [];
  if (items.length === 0) return null;
  return (
    <Lines label="Ληξιπρόθεσμα Τιμολόγια">
      {items.map((item) => (
        <Line
          key={item.id}
          mark="!"
          isUrgent
          tag="Ληξιπρόθεσμο"
          title={`Τιμολόγιο ${item.number}`}
          href={hrefOf("I8", { id: item.id })}
          sub={item.dueDate ? `έληγε ${fmtDate(item.dueDate)}` : undefined}
          amount={fmtMoney(item.remaining)}
        />
      ))}
    </Lines>
  );
}

function LedgerLines({ entries }: { entries: readonly LedgerEntry[] }) {
  return (
    <Lines label="Κινήσεις">
      {entries.map((entry, index) => (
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

const RECENT_ENTRIES = 5;

// Η Καρτέλα Πελάτη μέσα στη σελίδα: ληξιπρόθεσμα, οι πέντε τελευταίες κινήσεις (νεότερη πρώτη) και οι παλιότερες
// μαζεμένες. Το υπόλοιπο το λέει το κουτάκι «Χρωστά».
function MoneyTab({ ctx }: TabProps) {
  const entries = [...ctx.data.ledgerEntries].reverse();
  const older = entries.slice(RECENT_ENTRIES);
  return (
    <Sub id="b2-ledger">
      <OverdueInvoices ctx={ctx} />
      <h3 className="b2-sub-title">Τελευταίες κινήσεις</h3>
      {entries.length === 0 ? (
        <p className="ml-empty">Καμία κίνηση ακόμα.</p>
      ) : (
        <LedgerLines entries={entries.slice(0, RECENT_ENTRIES)} />
      )}
      <Fold label="Παλιότερες κινήσεις" count={older.length}>
        <LedgerLines entries={older} />
      </Fold>
      {ctx.data.ledgerFull && (
        <BoxLinks>
          <Link href={hrefOf("I5", { client: ctx.client.id })}>
            Άνοιγμα της Καρτέλας Πελάτη
          </Link>
        </BoxLinks>
      )}
    </Sub>
  );
}

function DetailsTab({ ctx }: TabProps) {
  return (
    <div className="b2-split">
      <Details ctx={ctx} />
      <People ctx={ctx} />
    </div>
  );
}

const PANELS: Readonly<Record<ClientTab, (props: TabProps) => ReactNode>> = {
  overview: Overview,
  sales: SalesTab,
  productions: ProductionsTab,
  money: MoneyTab,
  details: DetailsTab,
};

// Ο αριθμός δίπλα στην καρτέλα, όπου λέει κάτι: ανοιχτές Ευκαιρίες.
const countOf = (ctx: ClientPageCtx, tab: ClientTab): number | null =>
  tab === "sales" && ctx.d.openRows.length > 0 ? ctx.d.openRows.length : null;

// Όλες οι καρτέλες αποδίδονται μία φορά· η αλλαγή γίνεται στον browser (ClientTabsSwitch). Ό,τι φέρνει δικά του
// δεδομένα (Παραγωγές, Τι στάλθηκε, Χρήστες) έρχεται μέσα σε Suspense, για να μην καθυστερεί την κεφαλίδα.
export function ClientTabs({
  ctx,
  current,
  children,
}: {
  ctx: ClientPageCtx;
  current: ClientTab;
  children: ReactNode;
}) {
  const tabs = ctx.tabs.map((tab) => ({
    id: tab,
    label: CLIENT_TAB_LABELS[tab],
    href: hrefOf("B2", { id: ctx.client.id, tab }),
    count: countOf(ctx, tab),
  }));
  const panels = Object.fromEntries(
    ctx.tabs.map((tab) => {
      const Panel = PANELS[tab];
      return [
        tab,
        <Suspense key={tab} fallback={<p className="ml-empty">Φορτώνουν…</p>}>
          <Panel ctx={ctx} />
        </Suspense>,
      ];
    }),
  );
  return (
    <ClientTabsSwitch tabs={tabs} initial={current} panels={panels}>
      {children}
    </ClientTabsSwitch>
  );
}
