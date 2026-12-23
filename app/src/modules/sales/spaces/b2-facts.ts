import type { AgreementRow } from "@/modules/agreements";
import { fmtDate, fmtMoney } from "@/spaces/screens/shared";

import type { ClientReminder } from "../types";
import type { B2ActivityRow } from "./activity-rows";
import { activeAgreementText, type B2Ledger } from "./b2-adapter";
import type { ClientTab, NextStep } from "./b2-page-model";

// Οι μεγάλες καρτέλες της Επισκόπησης, μία ανά κατηγορία: Ευκαιρίες, Συμφωνία, Παραγωγές, Χρωστά, Επικοινωνία,
// Υπενθυμίσεις. Η καθεμιά λέει ένα νούμερο και το ένα πράγμα που μετράει, και ανοίγει την καρτέλα της (τη λίστα).
// Ό,τι δεν βλέπει ο Χρήστης λείπει. soon = κίτρινο (λήγει σε 30 μέρες), late = κόκκινη τελεία (πέρασε,
// ληξιπρόθεσμα), empty = τίποτα, μία λέξη αχνά.

export interface OverviewCard {
  label: string;
  value: string;
  hint: string;
  // Τρίτη, αχνή γραμμή (π.χ. ο τίτλος της Ευκαιρίας).
  detail?: string;
  tab: ClientTab;
  tone: "plain" | "soon" | "late" | "empty";
}

export interface CardsInput {
  next: NextStep | null;
  openOpportunities: number;
  agreements: readonly AgreementRow[] | null;
  ledger: B2Ledger | null;
  // null = ο Χρήστης δεν βλέπει τις Δραστηριότητες.
  activities: readonly B2ActivityRow[] | null;
  reminders: readonly ClientReminder[] | null;
  today: string;
  clientName?: string;
}

const countText = (n: number, one: string, many: string): string =>
  n === 1 ? `1 ${one}` : `${n} ${many}`;

const MS_PER_DAY = 86_400_000;
const SOON_DAYS = 30;

// Πόσες ανοιχτές και το πιο κοντινό Επόμενο βήμα· το «πέρασε» το λέει η κόκκινη τελεία.
function opportunitiesCard({ next, openOpportunities }: CardsInput): OverviewCard {
  const base = { label: "Ευκαιρίες", tab: "opportunities" as const };
  if (openOpportunities === 0)
    return { ...base, value: "Καμία ανοιχτή", hint: "", tone: "empty" };
  return {
    ...base,
    value: countText(openOpportunities, "ανοιχτή", "ανοιχτές"),
    hint: next ? `Επόμενο: ${next.step}, ${next.due}` : "χωρίς Επόμενο βήμα",
    detail: next?.title,
    tone: next?.isLate ? "late" : "plain",
  };
}

function agreementCard(
  input: CardsInput,
  agreements: readonly AgreementRow[],
): OverviewCard {
  const { today } = input;
  const base = { label: "Συμφωνία", tab: "agreements" as const };
  const active = agreements.find((a) => a.state === "active");
  if (!active) return { ...base, value: "Καμία", hint: "", tone: "empty" };
  const value =
    activeAgreementText(agreements, input.clientName) ?? active.title;
  if (active.endOn === null)
    return { ...base, value, hint: "χωρίς λήξη", tone: "plain" };
  const days = Math.round(
    (Date.parse(active.endOn) - Date.parse(today)) / MS_PER_DAY,
  );
  const left = days === 1 ? "σε 1 μέρα" : `σε ${days} μέρες`;
  return {
    ...base,
    value,
    hint: `λήγει ${fmtDate(active.endOn)} · ${days < 0 ? "έληξε" : left}`,
    tone: days <= SOON_DAYS ? "soon" : "plain",
  };
}

const debtNote = ({ balance, overdue }: B2Ledger): string | null => {
  if (balance <= 0) return null;
  if (overdue === 0) return "τίποτα ληξιπρόθεσμο";
  return overdue === balance
    ? "όλα ληξιπρόθεσμα"
    : `${fmtMoney(overdue)} ληξιπρόθεσμα`;
};

// Υπόλοιπο υπέρ του Πελάτη: «Πίστωση», όχι «0 €» με εξήγηση από κάτω.
function moneyCard(ledger: B2Ledger): OverviewCard {
  const base = { label: "Χρωστά", tab: "money" as const };
  const hint = [
    debtNote(ledger),
    ledger.toInvoice ? `${fmtMoney(ledger.toInvoice)} προς τιμολόγηση` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  if (ledger.balance < 0)
    return {
      ...base,
      value: `Πίστωση ${fmtMoney(-ledger.balance)}`,
      hint,
      tone: "plain",
    };
  return {
    ...base,
    value: fmtMoney(ledger.balance),
    hint,
    tone:
      ledger.overdue > 0 ? "late" : ledger.balance === 0 && !hint ? "empty" : "plain",
  };
}

// Πόσες ανοιχτές Παραγωγές και το επόμενο γύρισμα (φορτώνουν χωριστά, σε Suspense).
export function productionsCard(
  openProductions: number,
  filming: string | null,
): OverviewCard {
  const base = { label: "Παραγωγές", tab: "productions" as const };
  if (openProductions === 0 && filming === null)
    return { ...base, value: "Καμία ανοιχτή", hint: "", tone: "empty" };
  return {
    ...base,
    value: countText(openProductions, "ανοιχτή", "ανοιχτές"),
    hint: filming ? `Γύρισμα ${filming}` : "κανένα γύρισμα",
    tone: "plain",
  };
}

// Η τελευταία κίνηση (οι Δραστηριότητες έρχονται νεότερη πρώτη).
function commsCard(activities: readonly B2ActivityRow[]): OverviewCard {
  const base = { label: "Επικοινωνία", tab: "comms" as const };
  const [last] = activities;
  if (!last) return { ...base, value: "Καμία κίνηση", hint: "", tone: "empty" };
  return {
    ...base,
    value: last.when.split(",")[0] ?? last.when,
    hint: last.text,
    detail: `${last.kind} · ${last.by}`,
    tone: "plain",
  };
}

// Οι ανοιχτές «Υπενθύμισέ με»· κόκκινο όταν η πιο κοντινή έφτασε.
function remindersCard(
  reminders: readonly ClientReminder[],
  today: string,
): OverviewCard {
  const base = { label: "Υπενθυμίσεις", tab: "comms" as const };
  const [first] = [...reminders].sort((x, y) =>
    x.remindOn.localeCompare(y.remindOn),
  );
  if (!first) return { ...base, value: "Καμία", hint: "", tone: "empty" };
  return {
    ...base,
    value: countText(reminders.length, "ανοιχτή", "ανοιχτές"),
    hint: `${fmtDate(first.remindOn)} · ${first.note}`,
    tone: first.remindOn <= today ? "late" : "plain",
  };
}

// Η σειρά της Επισκόπησης· οι Παραγωγές μπαίνουν τρίτες από τη σελίδα, γιατί φορτώνουν χωριστά.
export const overviewCards = (input: CardsInput): OverviewCard[] =>
  [
    opportunitiesCard(input),
    input.agreements === null ? null : agreementCard(input, input.agreements),
    input.ledger === null ? null : moneyCard(input.ledger),
    input.activities === null ? null : commsCard(input.activities),
    input.reminders === null
      ? null
      : remindersCard(input.reminders, input.today),
  ].filter((card): card is OverviewCard => card !== null);
