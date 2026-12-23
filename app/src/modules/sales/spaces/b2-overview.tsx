import { SpacesClientSends, sendsCaps } from "@/modules/notifications";
import { ErrorNotice } from "@/spaces/screens/shared";

import { NO_MANAGER_LABEL } from "../labels";
import { ActivityLog } from "./b2-activity-log";
import { Fold, Line, Lines, Sub } from "./b2-box";
import { ClientContact } from "./b2-contact";
import { factsInputOf, type ClientPageCtx } from "./b2-context";
import { attentionItems } from "./b2-facts";
import { ClientPlace } from "./b2-place";
import { ClientReminders } from "./b2-reminders";
import { ChatLink } from "./b2-sections";

// Η καρτέλα «Σήμερα» (ό,τι θέλει προσοχή, κινήσεις, υπενθυμίσεις, συνομιλία) και τα «Στοιχεία» του Πελάτη.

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

// Ό,τι θέλει προσοχή τώρα· κάθε γραμμή ανοίγει το ίδιο το Τιμολόγιο, την Ευκαιρία ή τη Συμφωνία.
function Attention({ ctx }: { ctx: ClientPageCtx }) {
  const items = attentionItems(factsInputOf(ctx));
  return (
    <Sub id="b2-attention" title="Θέλει προσοχή">
      {items.length === 0 ? (
        <p className="ml-empty">Όλα εντάξει.</p>
      ) : (
        <Lines label="Θέλει προσοχή">
          {items.map((item) => (
            <Line
              key={item.key}
              mark={item.mark}
              isUrgent={item.tone === "late"}
              title={item.title}
              href={item.href}
              sub={item.sub}
              amount={item.amount}
            />
          ))}
        </Lines>
      )}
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

// Το «Τι στάλθηκε» μένει μαζεμένο· ανοιχτό μόνο όταν ο Χρήστης φιλτράρει.
const isFiltering = (ctx: ClientPageCtx): boolean =>
  ctx.sendsFilter.state !== "all" || ctx.sendsFilter.channel !== null;

// «Σήμερα»: αριστερά ό,τι θέλει προσοχή και οι κινήσεις, δεξιά υπενθυμίσεις, συνομιλία και τι στάλθηκε.
export function Overview({ ctx }: { ctx: ClientPageCtx }) {
  const has = (tab: "chat" | "activities" | "dispatches") =>
    ctx.allowed.includes(tab);
  return (
    <div className="b2-split">
      <div className="b2-overview-col">
        <Attention ctx={ctx} />
        {has("activities") && (
          <Sub id="b2-log" title="Τελευταίες κινήσεις">
            <Activities ctx={ctx} />
          </Sub>
        )}
      </div>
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
          <Sub id="b2-sent">
            <Fold label="Τι στάλθηκε" isOpen={isFiltering(ctx)}>
              <SpacesClientSends
                clientId={ctx.client.id}
                hasHistoryLink={sendsCaps(ctx.viewer).canView}
                filter={ctx.sendsFilter}
              />
            </Fold>
          </Sub>
        )}
      </div>
    </div>
  );
}
