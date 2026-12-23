import Link from "next/link";

import { can } from "@/modules/access";
import { SpacesHistoryLink } from "@/modules/audit";
import { hrefOf } from "@/spaces/data/screens";
import { Badge } from "@/spaces/screens/shared";

import { NO_MANAGER_LABEL } from "../labels";
import { initialsOf } from "./b2-box";
import type { ClientPageCtx } from "./b2-context";
import { ClientDelete } from "./b2-delete";
import { heroFacts, type HeroFact } from "./b2-facts";
import { ClientNewOpportunity } from "./b2-new-opportunity";
import { NoteToggle } from "./b2-note";
import { ClientTransfer } from "./b2-transfer";

// Η κεφαλίδα της Σελίδας Πελάτη στο ύφος των «Χρημάτων» (όπως I5/I8): στάδιο, όνομα, Πόλη, Υπεύθυνος και σχέση σε μία
// γραμμή, και τέσσερα κουτάκια (Επόμενο βήμα, Συμφωνία, Χρωστά, Επόμενο γύρισμα)· δεξιά «Άνοιγμα Ευκαιρίας», «Νέα Ευκαιρία», «Πρόσθεσε σημείωση» και «⋯» (Μεταβίβαση,
// Συγχώνευση διπλών, Ιστορικό, Διαγραφή ως κείμενο). Οι ροές τους μένουν ίδιες.

function StagePill({ ctx }: { ctx: ClientPageCtx }) {
  if (ctx.isReadOnly) return <Badge>Μόνο ανάγνωση</Badge>;
  return (
    <span className="b2-stage">
      <Badge tone="strong">{ctx.d.stage}</Badge>
      <details className="b2-why">
        <summary aria-label="Τι σημαίνει το στάδιο">?</summary>
        <p>
          Το στάδιο αλλάζει μόνο του, από τις Ευκαιρίες και τις Συμφωνίες του
          Πελάτη.
        </p>
      </details>
    </span>
  );
}

function MoreMenu({ ctx }: { ctx: ClientPageCtx }) {
  const assignable =
    ctx.caps.canTransfer && ctx.data.assignable?.ok
      ? ctx.data.assignable.data
      : null;
  // Χωρίς καμία ενέργεια το «⋯» δεν φαίνεται (π.χ. Χρήστης μόνο ανάγνωσης).
  const hasHistory = can(ctx.viewer, "audit.view");
  const canMerge = ctx.caps.canMerge;
  if (
    assignable === null &&
    !hasHistory &&
    !canMerge &&
    ctx.data.deleteState === null
  )
    return null;
  return (
    <details className="b2-menu">
      <summary aria-label="Περισσότερες ενέργειες">⋯</summary>
      <div className="b2-menu-body">
        {assignable !== null && (
          <ClientTransfer
            clientId={ctx.client.id}
            currentManagerId={ctx.client.managerId}
            assignable={assignable}
          />
        )}
        {canMerge && <Link href={hrefOf("B6")}>Συγχώνευση διπλών Πελατών</Link>}
        <SpacesHistoryLink
          viewer={ctx.viewer}
          entity="clients"
          id={ctx.client.id}
        />
        {ctx.data.deleteState && (
          <div className="b2-delete">
            <ClientDelete
              clientId={ctx.client.id}
              clientName={ctx.client.name}
              block={ctx.data.deleteState.deleteBlock}
            />
          </div>
        )}
      </div>
    </details>
  );
}

function HeroActions({ ctx }: { ctx: ClientPageCtx }) {
  const canLog = ctx.canEdit && ctx.data.activities !== null;
  return (
    <div className="ml-quick b2-hero-quick">
      {ctx.d.next && (
        <Link
          data-primary="true"
          href={hrefOf("B4", { id: ctx.d.next.opportunityId })}
        >
          Άνοιγμα Ευκαιρίας
        </Link>
      )}
      {ctx.canEdit && ctx.card !== null && (
        <ClientNewOpportunity
          clientId={ctx.client.id}
          clientName={ctx.client.name}
        />
      )}
      {canLog && (
        <NoteToggle
          clientId={ctx.client.id}
          rows={(ctx.data.activities ?? []).slice(0, 3)}
          kinds={ctx.data.lists?.activityKinds ?? []}
          openOpportunities={ctx.d.logOpportunities}
        />
      )}
      <MoreMenu ctx={ctx} />
    </div>
  );
}

// Υποψήφιος → Πρόταση → Συμφωνία (→ Ανανέωση), μικρά δίπλα στον Υπεύθυνο· το στάδιο αλλάζει μόνο του.
function Relationship({ ctx }: { ctx: ClientPageCtx }) {
  if (ctx.isReadOnly) return null;
  return (
    <ol className="b2-steps" aria-label="Σχέση με τον Πελάτη">
      {ctx.d.steps.map((step) => (
        <li
          key={step.label}
          data-state={step.state}
          aria-current={step.state === "current" ? "step" : undefined}
        >
          {step.label}
        </li>
      ))}
    </ol>
  );
}

function FactBody({ fact }: { fact: HeroFact }) {
  return (
    <>
      <span className="b2-fact-label">{fact.label}</span>
      <strong className="b2-fact-value">{fact.value}</strong>
      <small className="b2-fact-hint">{fact.hint}</small>
    </>
  );
}

// Τα τέσσερα κουτάκια· το καθένα ανοίγει την καρτέλα του, αν τη βλέπει ο Χρήστης.
function HeroFacts({ ctx }: { ctx: ClientPageCtx }) {
  const facts = heroFacts({
    next: ctx.d.next,
    agreements: ctx.data.agreements,
    ledger: ctx.tabs.includes("money") ? ctx.data.ledger : null,
    filming: ctx.tabs.includes("productions")
      ? ctx.d.filming
      : undefined,
    today: ctx.today,
  });
  return (
    <ul className="b2-facts" aria-label="Με μια ματιά">
      {facts.map((fact) => (
        <li key={fact.label}>
          {ctx.tabs.includes(fact.tab) ? (
            <a
              className="b2-fact"
              data-tone={fact.tone}
              href={hrefOf("B2", { id: ctx.client.id, tab: fact.tab })}
            >
              <FactBody fact={fact} />
            </a>
          ) : (
            <div className="b2-fact" data-tone={fact.tone}>
              <FactBody fact={fact} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ClientHero({ ctx }: { ctx: ClientPageCtx }) {
  const place = [
    ctx.client.city,
    ctx.isReadOnly
      ? null
      : `Υπεύθυνος: ${ctx.client.managerName ?? NO_MANAGER_LABEL}`,
  ].filter((part): part is string => Boolean(part));
  return (
    <header className="ml-hero b2-hero">
      <span className="b2-hero-clip" aria-hidden="true">
        <span className="ml-hero-mono">{initialsOf(ctx.client.name)}</span>
      </span>
      <div className="b2-hero-text">
        <StagePill ctx={ctx} />
        <h1>{ctx.client.name}</h1>
        <div className="b2-hero-sub">
          {place.length > 0 && <span>{place.join(" · ")}</span>}
          <Relationship ctx={ctx} />
        </div>
      </div>
      <HeroActions ctx={ctx} />
      <HeroFacts ctx={ctx} />
    </header>
  );
}
