import { toAgreementRowView, type AgreementRow } from "@/modules/agreements";
import { hrefOf } from "@/spaces/data/screens";
import { Badge, fmtDate } from "@/spaces/screens/shared";

import {
  agreementTone,
  priceText,
  withoutClientName,
} from "./b2-adapter";
import { Fold, Line, Lines, initialsOf } from "./b2-box";

// Τα περιεχόμενα των κουτιών της Σελίδας Πελάτη ως γραμμές «Χρημάτων» (ml-line): πλακίδιο, κατάσταση ως ετικέτα,
// όνομα με σύνδεσμο, αχνές λεπτομέρειες, ποσό και γρήγορα κουμπιά. Τα δεδομένα είναι τα ίδια με πριν.

// Η ψηφιακή υπογραφή του Πελάτη (όνομα και μέρα), ή ότι η πρόταση περιμένει ακόμα.
const signatureText = (agreement: AgreementRow): string | null => {
  if (agreement.signedAt)
    return `Υπογράφηκε ψηφιακά${agreement.signatoryName ? ` από ${agreement.signatoryName}` : ""}, ${fmtDate(agreement.signedAt)}`;
  return agreement.state === "proposal" ? "Περιμένει υπογραφή" : null;
};

function AgreementLine({
  agreement,
  clientName,
}: {
  agreement: AgreementRow;
  clientName: string;
}) {
  const view = toAgreementRowView(agreement);
  const title = withoutClientName(agreement.title, clientName);
  return (
    <Line
      mark={initialsOf(title)}
      tag={
        <Badge tone={agreementTone(agreement.state)}>{view.statusLabel}</Badge>
      }
      title={title}
      href={hrefOf("D2", { id: agreement.id })}
      sub={[signatureText(agreement), view.kindLabel, view.timeText, view.discountNote]
        .filter(Boolean)
        .join(" · ")}
      amount={
        priceText(agreement) ?? (
          <small>Ποσά: μόνο στις δικές σου Συμφωνίες.</small>
        )
      }
      quick={
        agreement.signedAt && agreement.total !== null ? (
          <a href={`/app/agreements/${agreement.id}/pdf`}>
            PDF
          </a>
        ) : undefined
      }
    />
  );
}

const isEnded = ({ state }: AgreementRow): boolean =>
  state === "expired" || state === "dissolved";

export function AgreementLines({
  agreements,
  clientName,
}: {
  agreements: readonly AgreementRow[];
  clientName: string;
}) {
  if (agreements.length === 0)
    return (
      <p className="muted">
        Καμία Συμφωνία ακόμα. Η πρώτη υπογεγραμμένη πρόταση θα εμφανιστεί εδώ.
      </p>
    );
  const current = agreements.filter((a) => !isEnded(a));
  const ended = agreements.filter(isEnded);
  return (
    <>
      {current.length > 0 && (
        <Lines label="Συμφωνίες">
          {current.map((a) => (
            <AgreementLine key={a.id} agreement={a} clientName={clientName} />
          ))}
        </Lines>
      )}
      <Fold
        label="Παλιές Συμφωνίες"
        count={ended.length}
        isOpen={current.length === 0}
      >
        <Lines label="Παλιές Συμφωνίες">
          {ended.map((a) => (
            <AgreementLine key={a.id} agreement={a} clientName={clientName} />
          ))}
        </Lines>
      </Fold>
    </>
  );
}

export interface B2ProductionRow {
  id: string;
  title: string;
  sub: string;
  state: string;
  isOpen: boolean;
}

// Οι Παραγωγές του Πελάτη. Γυρίσματα και βίντεο ανά Παραγωγή λείπουν: δεν υπάρχει ακόμα συγκεντρωτική ανάγνωση.
export function ProductionLines({
  rows,
}: {
  rows: readonly B2ProductionRow[];
}) {
  return (
    <Lines label="Παραγωγές">
      {rows.map((row) => (
        <Line
          key={row.id}
          mark={initialsOf(row.title)}
          isFaded={!row.isOpen}
          tag={
            <Badge tone={row.isOpen ? "strong" : undefined}>{row.state}</Badge>
          }
          title={row.title}
          href={hrefOf("G2", { id: row.id })}
          sub={row.sub}
        />
      ))}
    </Lines>
  );
}
