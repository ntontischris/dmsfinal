import Link from "next/link";

import { initialsOf } from "@/spaces/shell/avatar";
import { Badge, fmtDate } from "@/spaces/screens/shared";

import type { B1Columns, B1Row } from "./b1-adapter";

// Η κατάσταση δίνει το χρώμα της γραμμής: ενεργός = periwinkle, υποψήφιος = κίτρινη λεπτομέρεια, ανενεργός = αχνός.
const STATUS_TONE: Readonly<Record<string, string>> = {
  Ενεργός: "active",
  Υποψήφιος: "waiting",
  Ανενεργός: "inactive",
};

// Κάτω από το όνομα: Πόλη · Υπεύθυνος · τελευταία επαφή.
const factsOf = (row: B1Row, columns: B1Columns): readonly string[] => [
  ...(row.city ? [row.city] : []),
  ...(columns.showOwner ? [`Υπεύθυνος: ${row.owner || "—"}`] : []),
  ...(columns.showOpportunities && row.lastContact
    ? [`επαφή ${fmtDate(row.lastContact)}`]
    : []),
];

function NameCell({ row, columns }: { row: B1Row; columns: B1Columns }) {
  return (
    <td className="ml-main" data-label="Πελάτης">
      <strong>
        <Link href={row.href}>{row.name}</Link>
      </strong>
      <small>{factsOf(row, columns).join(" · ")}</small>
      {row.ownership && (
        <small>
          <Badge>{row.ownership.badge}</Badge> {row.ownership.note}
        </small>
      )}
      {row.isPossibleDuplicate && (
        <Link className="b1-duplicate" href={row.mergeHref}>
          Πιθανό διπλό: συγχώνευση ή όχι
        </Link>
      )}
    </td>
  );
}

function ContactCell({ row }: { row: B1Row }) {
  return (
    <td className="b1-cell" data-label="Επαφή">
      {row.contactName || "—"}
      {row.contactPhone && (
        <small>
          <a href={`tel:${row.contactPhone}`}>{row.contactPhone}</a>
        </small>
      )}
    </td>
  );
}

function AgreementCell({ row }: { row: B1Row }) {
  return (
    <td
      className="b1-cell"
      data-label="Συμφωνία"
      data-tone={row.agreement?.isEndingSoon ? "warn" : undefined}
    >
      {row.agreement?.text ?? "—"}
      {row.agreement?.isEndingSoon && <small>λήγει σύντομα</small>}
    </td>
  );
}

function NextStepCell({ row }: { row: B1Row }) {
  return (
    <td
      className="b1-cell"
      data-label="Επόμενο βήμα"
      data-tone={row.nextStep?.isLate ? "late" : undefined}
    >
      {row.nextStep?.text ?? "—"}
      {row.nextStep && (
        <small>
          {row.nextStep.isLate ? "εκπρόθεσμο · " : ""}
          {row.nextStep.due}
        </small>
      )}
    </td>
  );
}

interface ClientLineProps extends B1Columns {
  row: B1Row;
}

// Ένας Πελάτης, μία γραμμή-κάρτα με τις στήλες του καταλόγου: Πελάτης, Επαφή, Κατάσταση, Συμφωνία, Επόμενο βήμα, Χρωστά.
export function ClientLine({ row, ...columns }: ClientLineProps) {
  const isUrgent = row.nextStep?.isLate || row.month?.hasNoShoot;
  return (
    <tr
      className="ml-line b1-line"
      data-tone={row.status ? STATUS_TONE[row.status] : undefined}
      data-urgent={isUrgent ? "" : undefined}
    >
      <td className="ml-thumb" aria-hidden="true">
        {initialsOf(row.name)}
      </td>
      <NameCell row={row} columns={columns} />
      <ContactCell row={row} />
      <td className="b1-cell" data-label="Κατάσταση">
        <span className="ml-tag">{row.status ?? "—"}</span>
      </td>
      {columns.showAgreements && <AgreementCell row={row} />}
      {columns.showOpportunities && <NextStepCell row={row} />}
      {columns.showBalance && (
        <td className="ml-amount" data-label="Χρωστά">
          {row.hasBalance ? row.balance : "—"}
        </td>
      )}
    </tr>
  );
}

// Πελάτης άλλου πωλητή: μόνο το όνομα και ποιος τον έχει, χωρίς σύνδεσμο.
export function TakenLine({ row }: { row: B1Row }) {
  return (
    <tr className="ml-line b1-line taken" data-faded="">
      <td className="ml-thumb" aria-hidden="true">
        {initialsOf(row.name)}
      </td>
      <td className="ml-main" colSpan={6}>
        <strong className="part-title">{row.name}</strong>
        {row.ownership && (
          <small>
            <Badge>{row.ownership.badge}</Badge> {row.ownership.note}
          </small>
        )}
      </td>
    </tr>
  );
}
