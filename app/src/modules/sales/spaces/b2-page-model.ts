// B2 Σελίδα Πελάτη: καθαρές συναρτήσεις για την κεφαλίδα (στάδιο, Επόμενο βήμα) και για τις πέντε καρτέλες, με τις διευθύνσεις ?tab= να ανοίγουν τη σωστή.

import type { Step } from "@/spaces/kit/steps";
import { fmtDate } from "@/spaces/screens/shared";

import type { Opportunity } from "../types";
import type { B2Tab } from "./b2-adapter";

// Οι πέντε καρτέλες της σελίδας, στη σειρά τους. «Σήμερα» (overview): ό,τι θέλει προσοχή, κινήσεις, υπενθυμίσεις,
// συνομιλία. «Πωλήσεις»: Ευκαιρίες και Συμφωνίες μαζί (η ίδια ιστορία πώλησης).
export type ClientTab = "overview" | "sales" | "productions" | "money" | "details";

export const CLIENT_TAB_LABELS: Readonly<Record<ClientTab, string>> = {
  overview: "Σήμερα",
  sales: "Πωλήσεις",
  productions: "Παραγωγές",
  money: "Χρήματα",
  details: "Στοιχεία",
};

// Οι διευθύνσεις ?tab= (οι παλιές καρτέλες, τα ονόματα των παλιών κουτιών και των νέων καρτελών) ανοίγουν τη σωστή.
export const TAB_OF_PARAM: Readonly<Record<string, ClientTab>> = {
  overview: "overview",
  summary: "overview",
  opportunities: "sales",
  sales: "sales",
  work: "sales",
  agreements: "sales",
  productions: "productions",
  money: "money",
  ledger: "money",
  finance: "money",
  comms: "overview",
  chat: "overview",
  activities: "overview",
  dispatches: "overview",
  details: "details",
  users: "details",
  people: "details",
};

// Ποιες καρτέλες βλέπει ο Χρήστης, από τις ενότητες που δικαιούται. Σήμερα, Πωλήσεις και Στοιχεία πάντα.
export const clientTabsFor = (allowed: readonly B2Tab[]): ClientTab[] =>
  (
    [
      ["overview", true],
      ["sales", true],
      ["productions", allowed.includes("productions")],
      ["money", allowed.includes("ledger")],
      ["details", true],
    ] as const
  )
    .filter(([, isOn]) => isOn)
    .map(([tab]) => tab);

// Η καρτέλα που ανοίγει από το ?tab=· το «Σήμερα» όταν δεν υπάρχει, είναι άγνωστη ή δεν επιτρέπεται.
export const currentTabOf = (
  value: string | undefined,
  tabs: readonly ClientTab[],
): ClientTab => {
  const tab = value === undefined ? undefined : TAB_OF_PARAM[value];
  return tab !== undefined && tabs.includes(tab) ? tab : "overview";
};

// Η «Ανανέωση» φαίνεται μόνο όταν ανάψει (τρέχουσα)· αλλιώς η σχέση δείχνει 3 βήματα.
export const shownSteps = (steps: readonly Step[]): Step[] =>
  steps[3]?.state === "current" ? [...steps] : steps.slice(0, 3);

export const stageOf = (steps: readonly Step[]): string =>
  steps.find((step) => step.state === "current")?.label ?? "Υποψήφιος";

export interface NextStep {
  opportunityId: string;
  step: string;
  due: string;
  title: string;
  owner: string;
  isLate: boolean;
}

// Η ανοιχτή Ευκαιρία με το πιο κοντινό Επόμενο βήμα.
export const nextStepOf = (
  opportunities: readonly Opportunity[],
  today: string,
): NextStep | null => {
  const next = opportunities
    .filter((o) => o.outcome === "open" && o.nextStepDue !== null)
    .sort((x, y) =>
      (x.nextStepDue ?? "").localeCompare(y.nextStepDue ?? ""),
    )[0];
  if (!next?.nextStepDue) return null;
  return {
    opportunityId: next.id,
    step: next.nextStep === "" ? "Χωρίς περιγραφή" : next.nextStep,
    due: fmtDate(next.nextStepDue),
    title: next.title,
    owner: next.managerName ?? "Χωρίς υπεύθυνο",
    isLate: next.nextStepDue < today,
  };
};
