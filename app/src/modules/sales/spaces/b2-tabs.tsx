import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { SpacesClientUsers } from "@/modules/access";
import { SpacesGdprClientSection } from "@/modules/gdpr";
import { SpacesClientSends, sendsCaps } from "@/modules/notifications";
import { hrefOf } from "@/spaces/data/screens";
import { ErrorNotice } from "@/spaces/screens/shared";

import { ActivityLog } from "./b2-activity-log";
import { BoxLinks, Sub } from "./b2-box";
import type { ClientPageCtx } from "./b2-context";
import { InvoicesSection, LedgerEntryLines } from "./b2-invoices";
import { Details, Overview } from "./b2-overview";
import {
  CLIENT_TAB_LABELS,
  HIDDEN_TABS,
  type ClientTab,
} from "./b2-page-model";
import { ProductionsSection } from "./b2-productions";
import { ClientReminders } from "./b2-reminders";
import { AgreementLines } from "./b2-sections";
import { ClientTabsSwitch } from "./b2-tabs-switch";

// Η Σελίδα Πελάτη κάτω από την κεφαλίδα, όπως στο παλιό DMS: Επισκόπηση, Παραγωγές, Τιμολόγια, Συμφωνίες,
// Δραστηριότητα· η Επεξεργασία ανοίγει από την κεφαλίδα. Η αλλαγή καρτέλας δεν ξαναφορτώνει τη σελίδα.

interface TabProps {
  ctx: ClientPageCtx;
}

function People({ ctx }: TabProps) {
  const hasUsers = ctx.allowed.includes("users");
  if (!hasUsers && !ctx.d.isOwner) return null;
  return (
    <Sub id="b2-people" title="Portal και GDPR">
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

function ProductionsTab({ ctx }: TabProps) {
  return (
    <Sub id="b2-productions">
      <ProductionsSection
        clientId={ctx.client.id}
        clientName={ctx.client.name}
      />
    </Sub>
  );
}

function InvoicesTab({ ctx }: TabProps) {
  return (
    <Sub id="b2-invoices">
      {ctx.data.ledgerFull ? (
        <InvoicesSection clientId={ctx.client.id} />
      ) : (
        <LedgerEntryLines entries={ctx.data.ledgerEntries} />
      )}
    </Sub>
  );
}

// Μία καρτέλα για Συμβόλαιο και Συμφωνία (στο νέο DMS είναι το ίδιο έγγραφο): η ενεργή πάνω, με την υπογραφή της.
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

function Activities({ ctx }: TabProps) {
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

// Αριστερά όλο το ιστορικό (και η καταγραφή), δεξιά οι Υπενθυμίσεις μου και τα αυτόματα email που στάλθηκαν.
function ActivityTab({ ctx }: TabProps) {
  return (
    <div className="b2-split">
      {ctx.allowed.includes("activities") && (
        <Sub id="b2-log" title="Δραστηριότητα">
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
        {ctx.allowed.includes("dispatches") && (
          <Sub id="b2-sent" title="Τι στάλθηκε (αυτόματα email)">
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
  productions: ProductionsTab,
  invoices: InvoicesTab,
  agreements: AgreementsTab,
  activity: ActivityTab,
  details: DetailsTab,
};

// Όλες οι καρτέλες αποδίδονται μία φορά· η αλλαγή γίνεται στον browser (ClientTabsSwitch). Ό,τι φέρνει δικά του
// δεδομένα (Παραγωγές, Τιμολόγια, Τι στάλθηκε, Χρήστες) έρχεται μέσα σε Suspense, για να μην καθυστερεί την κεφαλίδα.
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
    count: null,
    isHidden: HIDDEN_TABS.includes(tab),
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
