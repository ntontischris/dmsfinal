import Link from "next/link";
import { Suspense } from "react";

import { hrefOf } from "@/spaces/data/screens";
import { ErrorNotice, fmtMoney } from "@/spaces/screens/shared";

import { NO_MANAGER_LABEL } from "../labels";
import { BoxLinks, Sub } from "./b2-box";
import { ClientContact } from "./b2-contact";
import type { ClientPageCtx } from "./b2-context";
import { loadClientInvoices } from "./b2-invoices";
import { invoiceTotals } from "./b2-numbers";
import { ClientPlace } from "./b2-place";
import { loadProductionRows } from "./b2-productions";

// Η «Επισκόπηση» (νούμερα, στοιχεία επικοινωνίας, πρόσφατη δραστηριότητα) και τα «Στοιχεία» της Επεξεργασίας.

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

function Tile({ label, value, isLate }: { label: string; value: string; isLate?: boolean }) {
  return (
    <div data-tone={isLate ? "late" : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Τα τέσσερα νούμερα του παλιού DMS: Παραγωγές, Τιμολογήθηκαν, Πληρώθηκαν, Ανεξόφλητο. Τα χρήματα μόνο για όποιον
// βλέπει τα Τιμολόγια (το Ανεξόφλητο και σε όποιον βλέπει μόνο την Καρτέλα)· το Ανεξόφλητο είναι το υπόλοιπο της Καρτέλας (υπέρ του Πελάτη = «Πίστωση»).
async function Numbers({ ctx }: { ctx: ClientPageCtx }) {
  const seesMoney = ctx.tabs.includes("invoices");
  const seesInvoices = seesMoney && ctx.data.ledgerFull;
  const seesProductions = ctx.tabs.includes("productions");
  const [productions, invoices] = await Promise.all([
    seesProductions ? loadProductionRows(ctx.client.id, ctx.client.name) : null,
    seesInvoices ? loadClientInvoices(ctx.client.id) : null,
  ]);
  const totals = invoices === null ? null : invoiceTotals(invoices);
  const balance = ctx.data.ledger?.balance ?? null;
  if (productions === null && totals === null && balance === null) return null;
  return (
    <dl className="b2-numbers">
      {productions !== null && (
        <Tile label="Παραγωγές" value={String(productions.length)} />
      )}
      {totals !== null && (
        <>
          <Tile label="Τιμολογήθηκαν" value={fmtMoney(totals.invoiced)} />
          <Tile label="Πληρώθηκαν" value={fmtMoney(totals.paid)} />
        </>
      )}
      {seesMoney && balance !== null && (
        <Tile
          label={balance < 0 ? "Πίστωση" : "Ανεξόφλητο"}
          value={fmtMoney(Math.abs(balance))}
          isLate={(ctx.data.ledger?.overdue ?? 0) > 0}
        />
      )}
    </dl>
  );
}

const linkOr = (value: string, href: string) =>
  value ? <a href={href}>{value}</a> : "—";

// Τα στοιχεία επικοινωνίας, μόνο για ανάγνωση· αλλάζουν στην «Επεξεργασία».
function Contact({ ctx }: { ctx: ClientPageCtx }) {
  const { client } = ctx;
  return (
    <Sub id="b2-reach" title="Στοιχεία επικοινωνίας">
      <dl className="ml-kv">
        <dt>Πρόσωπο</dt>
        <dd>{dash(client.contactName)}</dd>
        <dt>Email</dt>
        <dd>{linkOr(client.contactEmail, `mailto:${client.contactEmail}`)}</dd>
        <dt>Τηλέφωνο</dt>
        <dd>{linkOr(client.contactPhone, `tel:${client.contactPhone}`)}</dd>
        <dt>Διεύθυνση</dt>
        <dd>{dash([client.address, client.city].filter(Boolean).join(", "))}</dd>
        <dt>ΑΦΜ</dt>
        <dd>
          <span className="num">{client.afm ?? "—"}</span>
        </dd>
      </dl>
    </Sub>
  );
}

const RECENT = 5;

// Οι πέντε τελευταίες κινήσεις, μόνο για ανάγνωση· όλες και η καταγραφή στη «Δραστηριότητα».
function Recent({ ctx }: { ctx: ClientPageCtx }) {
  const rows = ctx.data.activities;
  return (
    <Sub id="b2-recent" title="Πρόσφατη δραστηριότητα">
      {rows === null ? (
        <ErrorNotice what="οι Δραστηριότητες" />
      ) : rows.length === 0 ? (
        <p className="ml-empty">Καμία κίνηση ακόμα.</p>
      ) : (
        <ul className="b2-recent">
          {rows.slice(0, RECENT).map((row) => (
            <li key={row.id}>
              <time>{row.when}</time>
              <span>
                {row.kind} · {row.text}
              </span>
            </li>
          ))}
        </ul>
      )}
      <BoxLinks>
        <Link href={hrefOf("B2", { id: ctx.client.id, tab: "activity" })}>
          Όλη η δραστηριότητα
        </Link>
      </BoxLinks>
    </Sub>
  );
}

// Η Επισκόπηση, όπως στο παλιό DMS: πάνω τα νούμερα, αριστερά τα στοιχεία, δεξιά η πρόσφατη δραστηριότητα.
export function Overview({ ctx }: { ctx: ClientPageCtx }) {
  return (
    <>
      <Suspense fallback={null}>
        <Numbers ctx={ctx} />
      </Suspense>
      <div className="b2-split">
        <Contact ctx={ctx} />
        {ctx.allowed.includes("activities") && <Recent ctx={ctx} />}
      </div>
    </>
  );
}
