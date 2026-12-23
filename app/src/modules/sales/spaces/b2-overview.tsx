import Link from "next/link";
import { Suspense } from "react";

import { hrefOf } from "@/spaces/data/screens";
import { ErrorNotice, fmtMoney } from "@/spaces/screens/shared";

import { NO_MANAGER_LABEL } from "../labels";
import { BoxLinks, Line, Lines, Sub, initialsOf } from "./b2-box";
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

// Ένα νούμερο της Επισκόπησης, στο κάδρο των καρτών των «Χρημάτων» (money-reel), χωρίς σύνδεσμο.
function Tile(props: { index: number; label: string; value: string; isLate?: boolean }) {
  return (
    <div
      className="money-reel b2-stat"
      data-tone={props.isLate ? undefined : "text"}
      data-urgent={props.isLate ? "" : undefined}
    >
      <span className="money-reel-vf" aria-hidden />
      <span className="money-reel-top">
        {String(props.index).padStart(2, "0")}
        {props.isLate && <i className="money-rec">ΚΑΘΥΣΤΕΡΕΙ</i>}
      </span>
      <strong className="b2-stat-value">{props.value}</strong>
      <span className="money-reel-title">{props.label}</span>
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
  const balance = seesMoney ? (ctx.data.ledger?.balance ?? null) : null;
  const tiles = [
    productions && { label: "Παραγωγές", value: String(productions.length) },
    totals && { label: "Τιμολογήθηκαν", value: fmtMoney(totals.invoiced) },
    totals && { label: "Πληρώθηκαν", value: fmtMoney(totals.paid) },
    balance !== null && {
      label: balance < 0 ? "Πίστωση" : "Ανεξόφλητο",
      value: fmtMoney(Math.abs(balance)),
      isLate: (ctx.data.ledger?.overdue ?? 0) > 0,
    },
  ].filter((tile) => !!tile);
  if (tiles.length === 0) return null;
  return (
    <div className="b2-numbers">
      {tiles.map((tile, index) => (
        <Tile key={tile.label} index={index + 1} {...tile} />
      ))}
    </div>
  );
}

// Τα στοιχεία επικοινωνίας ως γραμμές, μόνο για ανάγνωση· αλλάζουν στην «Επεξεργασία». Τα κενά δεν φαίνονται.
function Contact({ ctx }: { ctx: ClientPageCtx }) {
  const { client } = ctx;
  const rows = [
    { mark: initialsOf(client.contactName), tag: "Πρόσωπο", value: client.contactName, href: undefined },
    { mark: "@", tag: "Email", value: client.contactEmail, href: `mailto:${client.contactEmail}` },
    { mark: "☎", tag: "Τηλέφωνο", value: client.contactPhone, href: `tel:${client.contactPhone}` },
    { mark: "⌂", tag: "Διεύθυνση", value: [client.address, client.city].filter(Boolean).join(", "), href: undefined },
    { mark: "#", tag: "ΑΦΜ", value: client.afm ?? "", href: undefined },
  ].filter((row) => row.value);
  return (
    <Sub id="b2-reach" title="Στοιχεία επικοινωνίας">
      {rows.length === 0 ? (
        <p className="ml-empty">Κανένα στοιχείο ακόμα· πρόσθεσέ τα στην Επεξεργασία.</p>
      ) : (
        <Lines label="Στοιχεία επικοινωνίας">
          {rows.map((row) => (
            <Line
              key={row.tag}
              mark={row.mark}
              tag={row.tag}
              title={row.href ? <a href={row.href}>{row.value}</a> : row.value}
            />
          ))}
        </Lines>
      )}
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
        <Lines label="Πρόσφατη δραστηριότητα">
          {rows.slice(0, RECENT).map((row) => (
            <Line
              key={row.id}
              mark={initialsOf(row.kind)}
              tag={`${row.when} · ${row.kind}`}
              title={row.text}
              sub={row.by || undefined}
            />
          ))}
        </Lines>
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
      <div className="b2-split b2-overview-split">
        <Contact ctx={ctx} />
        {ctx.allowed.includes("activities") && <Recent ctx={ctx} />}
      </div>
    </>
  );
}
