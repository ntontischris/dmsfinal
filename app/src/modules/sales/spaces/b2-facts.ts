import type { AgreementRow } from "@/modules/agreements";
import { hrefOf } from "@/spaces/data/screens";
import { fmtDate, fmtMoney } from "@/spaces/screens/shared";

import { activeAgreementText, type B2Ledger } from "./b2-adapter";
import type { OverdueInvoice } from "./b2-load";
import type { ClientTab, NextStep } from "./b2-page-model";

// Η γραμμή σύνοψης της κεφαλίδας (Συμφωνία · Χρωστά · Επόμενο) και η λίστα «Θέλει προσοχή» του «Σήμερα».
// Ό,τι δεν υπάρχει ή δεν βλέπει ο Χρήστης λείπει. soon = κίτρινο (λήγει σε 30 μέρες), late = κόκκινη τελεία.

export type Tone = "plain" | "soon" | "late";

export interface HeaderFact {
  label: string;
  value: string;
  tab: ClientTab;
  tone: Tone;
}

export interface AttentionItem {
  key: string;
  mark: string;
  title: string;
  sub: string;
  amount?: string;
  // Το στοιχείο (Τιμολόγιο, Ευκαιρία, Συμφωνία) ή η καρτέλα του.
  href: string;
  tone: Tone;
}

export interface FactsInput {
  clientId: string;
  next: NextStep | null;
  agreements: readonly AgreementRow[] | null;
  ledger: B2Ledger | null;
  overdueInvoices: readonly OverdueInvoice[] | null;
  // null = κανένα γύρισμα· undefined = ο Χρήστης δεν βλέπει Παραγωγές.
  filming: string | null | undefined;
  today: string;
  clientName?: string;
}

const MS_PER_DAY = 86_400_000;
const SOON_DAYS = 30;

const activeOf = (agreements: readonly AgreementRow[] | null) =>
  agreements?.find((a) => a.state === "active") ?? null;

const daysUntil = (date: string, today: string): number =>
  Math.round((Date.parse(date) - Date.parse(today)) / MS_PER_DAY);

function agreementFact(input: FactsInput): HeaderFact | null {
  const active = activeOf(input.agreements);
  if (!active || !input.agreements) return null;
  const text =
    activeAgreementText(input.agreements, input.clientName) ?? active.title;
  const isSoon =
    active.endOn !== null && daysUntil(active.endOn, input.today) <= SOON_DAYS;
  return {
    label: "Συμφωνία",
    value: active.endOn ? `${text} ως ${fmtDate(active.endOn)}` : text,
    tab: "sales",
    tone: isSoon ? "soon" : "plain",
  };
}

// Χρέος μόνο όταν υπάρχει· υπόλοιπο υπέρ του Πελάτη = «Πίστωση».
function moneyFact(ledger: B2Ledger | null): HeaderFact | null {
  if (ledger === null || ledger.balance === 0) return null;
  if (ledger.balance < 0)
    return {
      label: "Πίστωση",
      value: fmtMoney(-ledger.balance),
      tab: "money",
      tone: "plain",
    };
  return {
    label: "Χρωστά",
    value:
      ledger.overdue > 0
        ? `${fmtMoney(ledger.balance)} · ${ledger.overdue === ledger.balance ? "ληξιπρόθεσμα" : `${fmtMoney(ledger.overdue)} ληξιπρόθεσμα`}`
        : fmtMoney(ledger.balance),
    tab: "money",
    tone: ledger.overdue > 0 ? "late" : "plain",
  };
}

const nextFact = (next: NextStep | null): HeaderFact | null =>
  next === null
    ? null
    : {
        label: "Επόμενο",
        value: `${next.step}, ${next.due}`,
        tab: "sales",
        tone: next.isLate ? "late" : "plain",
      };

export const headerFacts = (input: FactsInput): HeaderFact[] =>
  [agreementFact(input), moneyFact(input.ledger), nextFact(input.next)].filter(
    (fact): fact is HeaderFact => fact !== null,
  );

const invoiceItems = (invoices: readonly OverdueInvoice[]): AttentionItem[] =>
  invoices.map((invoice) => ({
    key: `invoice-${invoice.id}`,
    mark: "€",
    title: `Τιμολόγιο ${invoice.number}`,
    sub: invoice.dueDate ? `έληγε ${fmtDate(invoice.dueDate)}` : "ληξιπρόθεσμο",
    amount: fmtMoney(invoice.remaining),
    href: hrefOf("I8", { id: invoice.id }),
    tone: "late",
  }));

const nextItem = (next: NextStep): AttentionItem => ({
  key: "next",
  mark: "→",
  title: `${next.step}, ${next.due}`,
  sub: next.isLate ? `${next.title} · πέρασε` : next.title,
  href: hrefOf("B4", { id: next.opportunityId }),
  tone: next.isLate ? "late" : "plain",
});

function endingItem(input: FactsInput): AttentionItem | null {
  const active = activeOf(input.agreements);
  if (!active?.endOn) return null;
  const days = daysUntil(active.endOn, input.today);
  if (days > SOON_DAYS) return null;
  return {
    key: "ending",
    mark: "!",
    title: days < 0 ? "Η Συμφωνία έληξε" : "Λήγει η Συμφωνία",
    sub: `${active.title} · ${fmtDate(active.endOn)}`,
    href: hrefOf("D2", { id: active.id }),
    tone: "soon",
  };
}

// Πρώτα τα ληξιπρόθεσμα, μετά το Επόμενο βήμα, η Συμφωνία που λήγει και το επόμενο γύρισμα.
export const attentionItems = (input: FactsInput): AttentionItem[] =>
  [
    ...invoiceItems(input.overdueInvoices ?? []),
    input.next ? nextItem(input.next) : null,
    endingItem(input),
    input.filming
      ? {
          key: "filming",
          mark: "●",
          title: `Γύρισμα ${input.filming}`,
          sub: "δες τις Παραγωγές",
          href: hrefOf("B2", { id: input.clientId, tab: "productions" }),
          tone: "plain" as const,
        }
      : null,
  ].filter((item): item is AttentionItem => item !== null);
