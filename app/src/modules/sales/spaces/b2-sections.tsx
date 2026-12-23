import Link from "next/link";

import { toAgreementRowView, type AgreementRow } from "@/modules/agreements";
import { hrefOf } from "@/spaces/data/screens";
import { Badge } from "@/spaces/screens/shared";

import {
  agreementTone,
  priceText,
  withoutClientName,
  type B2OpportunityRow,
} from "./b2-adapter";
import { BoxLinks, Fold, Line, Lines, initialsOf } from "./b2-box";

// Τα περιεχόμενα των κουτιών της Σελίδας Πελάτη ως γραμμές «Χρημάτων» (ml-line): πλακίδιο, κατάσταση ως ετικέτα,
// όνομα με σύνδεσμο, αχνές λεπτομέρειες, ποσό και γρήγορα κουμπιά. Τα δεδομένα είναι τα ίδια με πριν.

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
      sub={[view.kindLabel, view.timeText, view.discountNote]
        .filter(Boolean)
        .join(" · ")}
      amount={
        priceText(agreement) ?? (
          <small>Ποσά: μόνο στις δικές σου Συμφωνίες.</small>
        )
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

export function OpportunityLines({
  rows,
}: {
  rows: readonly B2OpportunityRow[];
}) {
  return (
    <Lines label="Ευκαιρίες">
      {rows.map((row) => (
        <Line
          key={row.id}
          mark={initialsOf(row.title)}
          isUrgent={row.isForgotten}
          tag={
            <>
              <Badge tone={row.tone}>{row.badge}</Badge>
              {row.isForgotten && <Badge tone="attention">Ξεχασμένη</Badge>}
            </>
          }
          title={row.title}
          href={row.href}
          sub={row.sub}
          quick={
            row.proposal ? (
              <Link href={row.proposal.href}>{row.proposal.label}</Link>
            ) : undefined
          }
        />
      ))}
    </Lines>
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

export function ChatLink({ clientId }: { clientId: string }) {
  return (
    <BoxLinks>
      <Link href={hrefOf("J2", { id: clientId })}>Άνοιγμα της Συνομιλίας</Link>
    </BoxLinks>
  );
}
