import { Suspense } from "react";

import { NO_MANAGER_LABEL } from "../labels";
import { Sub } from "./b2-box";
import { CardItem } from "./b2-cards";
import { ClientContact } from "./b2-contact";
import type { ClientPageCtx } from "./b2-context";
import { overviewCards, type OverviewCard } from "./b2-facts";
import { ClientPlace } from "./b2-place";
import { ProductionsCard } from "./b2-productions";

// Η καρτέλα «Επισκόπηση» (μεγάλες καρτέλες, μία ανά κατηγορία) και τα «Στοιχεία» του Πελάτη.

const dash = (value: string): string => (value === "" ? "—" : value);

// Τα στοιχεία σε aside· το «Υπεύθυνος» μόνο για όποιον δεν βλέπει μόνο ανάγνωση.
export function Details({ ctx }: { ctx: ClientPageCtx }) {
  const { client } = ctx;
  return (
    <Sub id="b2-details" title="Στοιχεία">
      <aside className="b2-details" aria-label="Στοιχεία">
        <dl className="ml-kv">
          <dt>Επωνυμία</dt>
          <dd>{dash(client.legalName)}</dd>
          <dt>Πόλη</dt>
          <dd>{dash(client.city)}</dd>
          <dt>ΑΦΜ</dt>
          <dd>
            <span className="num">{client.afm ?? "—"}</span>
          </dd>
          <dt>Κύριο πρόσωπο</dt>
          <dd>
            <span className="b2-contact">
              <ClientContact
                key={client.id}
                client={client}
                canEdit={ctx.canEdit}
              />
            </span>
          </dd>
          <dt>Διεύθυνση</dt>
          <dd>
            <span className="b2-contact">
              <ClientPlace
                key={client.id}
                client={client}
                canEdit={ctx.canEdit}
              />
            </span>
          </dd>
          {!ctx.isReadOnly && (
            <>
              <dt>Υπεύθυνος</dt>
              <dd>{client.managerName ?? NO_MANAGER_LABEL}</dd>
            </>
          )}
        </dl>
      </aside>
    </Sub>
  );
}

const LOADING: OverviewCard = {
  label: "Παραγωγές",
  value: "…",
  hint: "",
  tab: "productions",
  tone: "empty",
};

// Μία μεγάλη καρτέλα ανά κατηγορία· πατώντας ανοίγει η λίστα της. Οι Παραγωγές φορτώνουν χωριστά (Suspense), τρίτες.
export function Overview({ ctx }: { ctx: ClientPageCtx }) {
  const cards = overviewCards({
    next: ctx.d.next,
    openOpportunities: ctx.d.openRows.length,
    agreements: ctx.data.agreements,
    ledger: ctx.tabs.includes("money") ? ctx.data.ledger : null,
    activities: ctx.data.activities,
    reminders: ctx.data.reminders,
    today: ctx.today,
    clientName: ctx.client.name,
  });
  const cut = cards.findIndex(
    (card) => card.tab !== "opportunities" && card.tab !== "agreements",
  );
  const head = cut === -1 ? cards : cards.slice(0, cut);
  const tail = cut === -1 ? [] : cards.slice(cut);
  return (
    <ul className="b2-cards" aria-label="Επισκόπηση">
      {head.map((card) => (
        <CardItem key={card.label} ctx={ctx} card={card} />
      ))}
      {ctx.tabs.includes("productions") && (
        <Suspense fallback={<CardItem ctx={ctx} card={LOADING} />}>
          <ProductionsCard ctx={ctx} />
        </Suspense>
      )}
      {tail.map((card) => (
        <CardItem key={card.label} ctx={ctx} card={card} />
      ))}
    </ul>
  );
}
