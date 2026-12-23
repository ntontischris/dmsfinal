import Link from "next/link";

import { hrefOf } from "@/spaces/data/screens";

import { NO_MANAGER_LABEL } from "../labels";
import { BoxLinks, Line, Lines, Sub, initialsOf } from "./b2-box";
import { ClientContact } from "./b2-contact";
import type { ClientPageCtx } from "./b2-context";
import { ClientPlace } from "./b2-place";
import { ClientReminders } from "./b2-reminders";

// Η καρτέλα «Επισκόπηση» (τι τρέχει τώρα, χρήματα, υπενθυμίσεις, τελευταίες κινήσεις) και τα «Στοιχεία» του Πελάτη.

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

// «Τρέχει τώρα»: η ενεργή Συμφωνία, το επόμενο γύρισμα και οι ανοιχτές Ευκαιρίες, μία πρόταση η καθεμία.
function RunningNow({ ctx }: { ctx: ClientPageCtx }) {
  const hasAgreements = ctx.allowed.includes("agreements");
  const active = ctx.d.activeAgreement;
  return (
    <Sub title="Τρέχει τώρα">
      {hasAgreements && (
        <p className="b2-line">
          {active ? `Συμφωνία: ${active}.` : "Καμία ενεργή Συμφωνία."}
          {ctx.d.agreementEnd && ` ${ctx.d.agreementEnd.text}.`}
        </p>
      )}
      {ctx.d.filming && (
        <p className="b2-filming">Επόμενο γύρισμα: {ctx.d.filming.text}</p>
      )}
      {ctx.d.openRows.map((row) => (
        <p key={row.id} className="b2-line">
          Ευκαιρία <Link href={row.href}>«{row.title}»</Link> · {row.badge}
        </p>
      ))}
      {!hasAgreements && ctx.d.openRows.length === 0 && !ctx.d.filming && (
        <p className="ml-empty">Τίποτα ανοιχτό αυτή τη στιγμή.</p>
      )}
    </Sub>
  );
}

function Money({ ctx }: { ctx: ClientPageCtx }) {
  if (ctx.d.money === null) return null;
  return (
    <Sub title="Χρήματα">
      <p className="b2-line">{ctx.d.money}</p>
      <BoxLinks>
        <Link href={tabHref(ctx, "money")}>Δες την Καρτέλα</Link>
      </BoxLinks>
    </Sub>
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

// Σε τρεις στήλες, ώστε να χωρά σε μία οθόνη: τι τρέχει, χρήματα, υπενθυμίσεις και τελευταίες κινήσεις.
export function Overview({ ctx }: { ctx: ClientPageCtx }) {
  return (
    <div className="b2-overview">
      <RunningNow ctx={ctx} />
      <Money ctx={ctx} />
      <div className="b2-overview-col">
        <Reminders ctx={ctx} />
        <Recent ctx={ctx} />
      </div>
    </div>
  );
}
