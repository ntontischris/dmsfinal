import type { AgreementRow } from "@/modules/agreements";
import { fmtDate, fmtMoney } from "@/spaces/screens/shared";

import { activeAgreementText, type B2Ledger } from "./b2-adapter";
import type { ClientTab, NextStep } from "./b2-page-model";

// Τα τέσσερα κουτάκια της κεφαλίδας: Επόμενο βήμα, Συμφωνία, Χρωστά, Επόμενο γύρισμα. Ό,τι δεν βλέπει ο Χρήστης λείπει.
// soon = κίτρινο (λήγει σε 30 μέρες), late = κόκκινη τελεία (πέρασε, ληξιπρόθεσμα).

export interface HeroFact {
  label: string;
  value: string;
  hint: string;
  tab: ClientTab;
  tone: "plain" | "soon" | "late";
}

export interface FactsInput {
  next: NextStep | null;
  agreements: readonly AgreementRow[] | null;
  ledger: B2Ledger | null;
  // null = ο Χρήστης δεν βλέπει Παραγωγές.
  filming: string | null | undefined;
  today: string;
}

const MS_PER_DAY = 86_400_000;
const SOON_DAYS = 30;

const nextFact = (next: NextStep | null): HeroFact =>
  next === null
    ? {
        label: "Επόμενο βήμα",
        value: "Κανένα",
        hint: "καμία ανοιχτή Ευκαιρία με ημερομηνία",
        tab: "opportunities",
        tone: "plain",
      }
    : {
        label: "Επόμενο βήμα",
        value: `${next.step}, ${next.due}`,
        hint: `«${next.title}» · ${next.owner}${next.isLate ? " · πέρασε" : ""}`,
        tab: "opportunities",
        tone: next.isLate ? "late" : "plain",
      };

function agreementFact(
  agreements: readonly AgreementRow[],
  today: string,
): HeroFact {
  const base = { label: "Συμφωνία", tab: "agreements" as const };
  const active = agreements.find((a) => a.state === "active");
  if (!active)
    return { ...base, value: "Καμία ενεργή", hint: "—", tone: "plain" };
  const value = activeAgreementText(agreements) ?? active.title;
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

const debtNote = ({ balance, overdue }: B2Ledger): string => {
  if (balance < 0) return `υπέρ του Πελάτη ${fmtMoney(-balance)}`;
  if (overdue > 0)
    return overdue === balance
      ? "όλα ληξιπρόθεσμα"
      : `${fmtMoney(overdue)} ληξιπρόθεσμα`;
  return balance === 0 ? "δεν χρωστά" : "τίποτα ληξιπρόθεσμο";
};

function moneyFact(ledger: B2Ledger): HeroFact {
  const base = { label: "Χρωστά", tab: "money" as const };
  const toInvoice = ledger.toInvoice
    ? ` · ${fmtMoney(ledger.toInvoice)} προς τιμολόγηση`
    : "";
  return {
    ...base,
    value: fmtMoney(Math.max(ledger.balance, 0)),
    hint: `${debtNote(ledger)}${toInvoice}`,
    tone: ledger.overdue > 0 ? "late" : "plain",
  };
}

const filmingFact = (filming: string | null): HeroFact => ({
  label: "Επόμενο γύρισμα",
  value: filming ?? "—",
  hint: filming === null ? "κανένα προγραμματισμένο" : "δες τις Παραγωγές",
  tab: "productions",
  tone: "plain",
});

export const heroFacts = (input: FactsInput): HeroFact[] =>
  [
    nextFact(input.next),
    input.agreements === null
      ? null
      : agreementFact(input.agreements, input.today),
    input.ledger === null ? null : moneyFact(input.ledger),
    input.filming === undefined ? null : filmingFact(input.filming),
  ].filter((fact): fact is HeroFact => fact !== null);
