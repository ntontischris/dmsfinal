import { agreementCaps } from "@/modules/agreements";
import { isOwner, type Viewer } from "@/modules/access";
import type { ClientSendsFilter } from "@/modules/notifications";

import type { ClientDetail, ClientRow, Opportunity, SalesCaps } from "../types";
import {
  nextFilmingText,
  opportunityRows,
  relationshipSteps,
  type B2OpportunityRow,
  type B2Tab,
} from "./b2-adapter";
import type { FactsInput } from "./b2-facts";
import type { Loaded } from "./b2-load";
import {
  nextStepOf,
  stageOf,
  shownSteps,
  type ClientTab,
  type NextStep,
} from "./b2-page-model";

// Ό,τι μοιράζονται τα κομμάτια της Σελίδας Πελάτη: τα δεδομένα όπως φόρτωσαν και ό,τι βγαίνει από αυτά μία φορά.

export interface ClientPageInput {
  viewer: Viewer;
  client: ClientDetail;
  card: ClientRow | null;
  caps: SalesCaps;
  canEdit: boolean;
  isReadOnly: boolean;
  data: Loaded;
  allowed: readonly B2Tab[];
  tabs: readonly ClientTab[];
  today: string;
  sendsFilter: ClientSendsFilter;
  // Πρόσβαση μέσω δικής του Ευκαιρίας σε Πελάτη άλλου πωλητή.
  grantedVia: Opportunity | undefined;
}

export interface ClientDerived {
  stage: string;
  filming: string | null;
  next: NextStep | null;
  rows: B2OpportunityRow[];
  openRows: B2OpportunityRow[];
  // Οι ανοιχτές Ευκαιρίες στις οποίες γράφει Δραστηριότητα ο Χρήστης.
  logOpportunities: { id: string; title: string }[];
  isOwner: boolean;
}

export type ClientPageCtx = ClientPageInput & { d: ClientDerived };

const labelsOf = (
  items: readonly { id: string; label: string }[],
): Record<string, string> =>
  Object.fromEntries(items.map((item) => [item.id, item.label]));

const rowsOf = (p: ClientPageInput): B2OpportunityRow[] =>
  opportunityRows({
    opportunities: p.data.opportunities,
    stageLabels: labelsOf(p.data.lists?.stages ?? []),
    agreements: p.data.agreements ?? [],
    clientManagerId: p.client.managerId,
    canPropose: p.canEdit && agreementCaps(p.viewer).canDraft,
    today: p.today,
  });

export function deriveClientPage(p: ClientPageInput): ClientDerived {
  const { data, caps } = p;
  const steps = shownSteps(
    relationshipSteps(
      data.opportunities,
      data.agreements ?? [],
      data.isRenewalDue,
    ),
  );
  const stage = stageOf(steps);
  const open = data.opportunities.filter((o) => o.outcome === "open");
  const rows = rowsOf(p);
  return {
    stage,
    filming: nextFilmingText(data.nextFilming),
    next: nextStepOf(data.opportunities, p.today),
    rows,
    openRows: rows.filter((row) => open.some((o) => o.id === row.id)),
    logOpportunities: open
      .filter((o) => caps.manageScope === "all" || o.managerId === caps.userId)
      .map((o) => ({ id: o.id, title: o.title })),
    isOwner: isOwner(p.viewer),
  };
}

// Ό,τι χρειάζονται η γραμμή σύνοψης και το «Θέλει προσοχή»· Χρήματα και Παραγωγές μόνο για όποιον τα βλέπει.
export const factsInputOf = (ctx: ClientPageCtx): FactsInput => {
  const seesMoney = ctx.tabs.includes("money");
  return {
    clientId: ctx.client.id,
    next: ctx.d.next,
    agreements: ctx.data.agreements,
    ledger: seesMoney ? ctx.data.ledger : null,
    overdueInvoices: seesMoney ? ctx.data.overdueInvoices : null,
    filming: ctx.tabs.includes("productions") ? ctx.d.filming : undefined,
    today: ctx.today,
    clientName: ctx.client.name,
  };
};
