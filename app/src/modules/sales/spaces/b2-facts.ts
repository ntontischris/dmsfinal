import type { AgreementRow } from "@/modules/agreements";
import { hrefOf } from "@/spaces/data/screens";
import { fmtDate, fmtMoney } from "@/spaces/screens/shared";

import { activeAgreementText, type B2Ledger } from "./b2-adapter";
import type { ClientTab, NextStep } from "./b2-page-model";

// Τα τέσσερα κουτάκια της κεφαλίδας: Επόμενο βήμα, Συμφωνία, Χρωστά, Επόμενο γύρισμα. Ό,τι δεν βλέπει ο Χρήστης λείπει.
// soon = κίτρινο (λήγει σε 30 μέρες), late = κόκκινη τελεία (πέρασε, ληξιπρόθεσμα), empty = τίποτα, μία λέξη αχνά.

export interface HeroFact {
  label: string;
  value: string;
  hint: string;
  tab: ClientTab;
  // Πού ανοίγει, όταν όχι στην καρτέλα (π.χ. η Ευκαιρία του Επόμενου βήματος).
  href?: string;
  tone: "plain" | "soon" | "late" | "empty";
}

export interface FactsInput {
  next: NextStep | null;
  agreements: readonly AgreementRow[] | null;
  ledger: B2Ledger | null;
  // null = ο Χρήστης δεν βλέπει Παραγωγές.
  filming: string | null | undefined;
  today: string;
  clientName?: string;
}

const MS_PER_DAY = 86_400_000;
const SOON_DAYS = 30;

// Ο Υπεύθυνος φαίνεται ήδη στην κεφαλίδα και το «πέρασε» το λέει η κόκκινη τελεία: κάτω μόνο η Ευκαιρία.
const nextFact = (next: NextStep | null): HeroFact =>
  next === null
    ? {
        label: "Επόμενο βήμα",
        value: "Κανένα",
        hint: "",
        tab: "opportunities",
        tone: "empty",
      }
    : {
        label: "Επόμενο βήμα",
        value: `${next.step}, ${next.due}`,
        hint: next.title,
        tab: "opportunities",
        href: hrefOf("B4", { id: next.opportunityId }),
        tone: next.isLate ? "late" : "plain",
      };

function agreementFact(input: FactsInput, agreements: readonly AgreementRow[]): HeroFact {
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
function moneyFact(ledger: B2Ledger): HeroFact {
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

const filmingFact = (filming: string | null): HeroFact => ({
  label: "Επόμενο γύρισμα",
  value: filming ?? "Κανένα",
  hint: "",
  tab: "productions",
  tone: filming === null ? "empty" : "plain",
});

export const heroFacts = (input: FactsInput): HeroFact[] =>
  [
    nextFact(input.next),
    input.agreements === null
      ? null
      : agreementFact(input, input.agreements),
    input.ledger === null ? null : moneyFact(input.ledger),
    input.filming === undefined ? null : filmingFact(input.filming),
  ].filter((fact): fact is HeroFact => fact !== null);
