import Link from "next/link";
import { Suspense } from "react";

import { hrefOf } from "@/spaces/data/screens";

import { NO_MANAGER_LABEL } from "../labels";
import { BoxLinks, Line, Lines, Sub, initialsOf } from "./b2-box";
import { ClientContact } from "./b2-contact";
import type { ClientPageCtx } from "./b2-context";
import { ClientPlace } from "./b2-place";
import { RunningProductions } from "./b2-productions";
import { ClientReminders } from "./b2-reminders";
import { OpportunityLines } from "./b2-sections";

// Η καρτέλα «Επισκόπηση» (τι τρέχει τώρα, τελευταίες κινήσεις, υπενθυμίσεις) και τα «Στοιχεία» του Πελάτη.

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

const tabHref = (ctx: ClientPageCtx, tab: string): string =>
  hrefOf("B2", { id: ctx.client.id, tab });

// «Τρέχει τώρα»: ανοιχτές Ευκαιρίες και Παραγωγές. Συμφωνία, χρέος και γύρισμα τα λένε ήδη τα κουτάκια της κεφαλίδας.
function RunningNow({ ctx }: { ctx: ClientPageCtx }) {
  const { openRows } = ctx.d;
  return (
    <>
      <Sub title="Ανοιχτές Ευκαιρίες">
        {openRows.length === 0 ? (
          <p className="muted">Καμία ανοιχτή.</p>
        ) : (
          <OpportunityLines rows={openRows} />
        )}
      </Sub>
      {ctx.tabs.includes("productions") && (
        <Sub title="Ανοιχτές Παραγωγές">
          <Suspense fallback={<p className="ml-empty">Φορτώνουν…</p>}>
            <RunningProductions
              clientId={ctx.client.id}
              clientName={ctx.client.name}
            />
          </Suspense>
        </Sub>
      )}
    </>
  );
}

function Reminders({ ctx }: { ctx: ClientPageCtx }) {
  const reminders = ctx.data.reminders;
  if (reminders === null) return null;
  return (
    <Sub title="Υπενθυμίσεις μου">
      <ClientReminders clientId={ctx.client.id} reminders={reminders} />
    </Sub>
  );
}

// Οι τρεις τελευταίες Δραστηριότητες· όλες στην «Επικοινωνία».
function Recent({ ctx }: { ctx: ClientPageCtx }) {
  const rows = ctx.data.activities;
  if (rows === null) return null;
  return (
    <Sub title="Τελευταίες κινήσεις">
      {rows.length === 0 ? (
        <p className="ml-empty">Καμία κίνηση ακόμα.</p>
      ) : (
        <Lines label="Τελευταίες κινήσεις">
          {rows.slice(0, 3).map((row) => (
            <Line
              key={row.id}
              mark={initialsOf(row.by)}
              tag={row.kind}
              title={row.text}
              href={
                ctx.tabs.includes("comms") ? tabHref(ctx, "comms") : undefined
              }
              sub={`${row.when} · ${row.by}`}
            />
          ))}
        </Lines>
      )}
      {ctx.tabs.includes("comms") && (
        <BoxLinks>
          <Link href={tabHref(ctx, "comms")}>Όλη η Επικοινωνία</Link>
        </BoxLinks>
      )}
    </Sub>
  );
}

// Σε στήλες, ώστε να χωρά σε μία οθόνη: τι τρέχει, τελευταίες κινήσεις, υπενθυμίσεις.
export function Overview({ ctx }: { ctx: ClientPageCtx }) {
  return (
    <div className="b2-overview">
      <div className="b2-overview-col">
        <RunningNow ctx={ctx} />
      </div>
      <Recent ctx={ctx} />
      <Reminders ctx={ctx} />
    </div>
  );
}
