import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { SpacesClientUsers } from "@/modules/access";
import { SpacesGdprClientSection } from "@/modules/gdpr";
import { SpacesClientSends, sendsCaps } from "@/modules/notifications";
import { hrefOf } from "@/spaces/data/screens";
import { ErrorNotice, fmtDate, fmtMoney } from "@/spaces/screens/shared";

import { ActivityLog } from "./b2-activity-log";
import { BoxLinks, Fold, Line, Lines, Sub } from "./b2-box";
import type { ClientPageCtx } from "./b2-context";
import type { LedgerEntry } from "./b2-load";
import { Details, Overview } from "./b2-overview";
import { CLIENT_TAB_LABELS, type ClientTab } from "./b2-page-model";
import { AgreementLines, ChatLink, OpportunityLines } from "./b2-sections";
import { ProductionsSection } from "./b2-productions";
import { ClientReminders } from "./b2-reminders";
import { ClientTabsSwitch } from "./b2-tabs-switch";

// Η Σελίδα Πελάτη κάτω από την κεφαλίδα: επτά καρτέλες (Επισκόπηση, Ευκαιρίες, Συμφωνίες, Παραγωγές, Χρήματα,
// Επικοινωνία, Στοιχεία). Η αλλαγή καρτέλας δεν ξαναφορτώνει τη σελίδα· ο σύνδεσμος ?tab= μένει για ανανέωση.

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

function OpportunitiesTab({ ctx }: TabProps) {
  const { rows, openRows } = ctx.d;
  const closed = rows.filter((row) => !openRows.includes(row));
  return (
    <Sub id="b2-opportunities">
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
  );
}

function AgreementsTab({ ctx }: TabProps) {
  return (
    <Sub id="b2-agreements">
      <AgreementLines
        agreements={ctx.data.agreements ?? []}
        clientName={ctx.client.name}
      />
      <BoxLinks>
        <Link href={hrefOf("D1")}>Όλες οι Συμφωνίες</Link>
      </BoxLinks>
    </Sub>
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

function Activities({ ctx }: { ctx: ClientPageCtx }) {
  if (ctx.data.activities === null)
    return <ErrorNotice what="οι Δραστηριότητες" />;
  return (
    <ActivityLog
      clientId={ctx.client.id}
      rows={ctx.data.activities}
      canLog={ctx.canEdit}
      kinds={ctx.data.lists?.activityKinds ?? []}
      openOpportunities={ctx.d.logOpportunities}
      isLines
    />
  );
}

// Αριστερά οι Δραστηριότητες (εκεί γράφεις), δίπλα η Συνομιλία και το Τι στάλθηκε.
function CommsTab({ ctx }: TabProps) {
  const has = (tab: "chat" | "activities" | "dispatches") =>
    ctx.allowed.includes(tab);
  return (
    <div className="b2-split">
      {has("activities") && (
        <Sub id="b2-log" title="Δραστηριότητες">
          <Activities ctx={ctx} />
        </Sub>
      )}
      <div className="b2-overview-col">
        {ctx.data.reminders !== null && (
          <Sub id="b2-reminders" title="Υπενθυμίσεις μου">
            <ClientReminders
              clientId={ctx.client.id}
              reminders={ctx.data.reminders}
            />
          </Sub>
        )}
        {has("chat") && (
          <Sub id="b2-chat" title="Συνομιλία με τον Πελάτη">
            <ChatLink clientId={ctx.client.id} />
          </Sub>
        )}
        {has("dispatches") && (
          <Sub id="b2-sent" title="Τι στάλθηκε">
            <SpacesClientSends
              clientId={ctx.client.id}
              hasHistoryLink={sendsCaps(ctx.viewer).canView}
              filter={ctx.sendsFilter}
            />
          </Sub>
        )}
      </div>
    </div>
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
  opportunities: OpportunitiesTab,
  agreements: AgreementsTab,
  productions: ProductionsTab,
  money: MoneyTab,
  comms: CommsTab,
  details: DetailsTab,
};

// Ο αριθμός δίπλα στην καρτέλα, όπου λέει κάτι: ανοιχτές Ευκαιρίες, Συμφωνίες.
const countOf = (ctx: ClientPageCtx, tab: ClientTab): number | null => {
  if (tab === "opportunities") return ctx.d.openRows.length;
  if (tab === "agreements") return ctx.data.agreements?.length ?? null;
  return null;
};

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
