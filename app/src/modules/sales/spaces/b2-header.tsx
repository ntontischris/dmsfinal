import Link from "next/link";
import { Suspense } from "react";

import { can } from "@/modules/access";
import { SpacesHistoryLink } from "@/modules/audit";
import { hrefOf } from "@/spaces/data/screens";
import { Badge } from "@/spaces/screens/shared";

import { NO_MANAGER_LABEL } from "../labels";
import { initialsOf } from "./b2-box";
import type { ClientPageCtx } from "./b2-context";
import { ClientDelete } from "./b2-delete";
import { PortalStatus } from "./b2-portal";
import { ClientTransfer } from "./b2-transfer";

// Η κεφαλίδα της Σελίδας Πελάτη στο ύφος των «Χρημάτων» (όπως I5/I8): όνομα, στάδιο (μικρή ετικέτα, αλλάζει μόνο του),
// Πόλη, Υπεύθυνος και το portal (ενεργός, προσκλήθηκε ή το κουμπί της πρόσκλησης)· δεξιά «Συνομιλία»,
// «Επεξεργασία» και «⋯» (Μεταβίβαση,
// Συγχώνευση διπλών, Ιστορικό, Διαγραφή ως κείμενο). Οι ροές τους μένουν ίδιες.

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
  return (
    <div className="ml-quick b2-hero-quick">
      {ctx.allowed.includes("chat") && (
        <Link href={hrefOf("J2", { id: ctx.client.id })}>Συνομιλία</Link>
      )}
      <Link href={hrefOf("B2", { id: ctx.client.id, tab: "details" })}>
        Επεξεργασία
      </Link>
      <MoreMenu ctx={ctx} />
    </div>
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
    <header className="ml-hero b2-hero" data-own-head>
      <span className="b2-hero-clip" aria-hidden="true">
        <span className="ml-hero-mono">{initialsOf(ctx.client.name)}</span>
      </span>
      <div className="b2-hero-text">
        <h1>{ctx.client.name}</h1>
        <div className="b2-hero-sub">
          {ctx.isReadOnly ? (
            <Badge>Μόνο ανάγνωση</Badge>
          ) : (
            <Badge tone="strong">{ctx.d.stage}</Badge>
          )}
          {place.length > 0 && <span>{place.join(" · ")}</span>}
          {ctx.allowed.includes("users") && (
            <Suspense fallback={null}>
              <PortalStatus clientId={ctx.client.id} />
            </Suspense>
          )}
        </div>
      </div>
      <HeroActions ctx={ctx} />
    </header>
  );
}
