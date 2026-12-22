import Link from "next/link";

import type { ClientStatus } from "../types";
import type { B1Row } from "./b1-adapter";
import { applyB1Filters, b1Href, type B1Filters } from "./b1-filters";

// Οι καρτέλες της λίστας (όπως στο παλιό DMS): Όλοι, Ενεργοί, Υποψήφιοι, Ανενεργοί. Η κατάσταση βγαίνει από τις
// Συμφωνίες (authz.client_status), οπότε κάτω από τις καρτέλες λέμε τον κανόνα με μία πρόταση.
const TABS: readonly { status: ClientStatus | null; label: string }[] = [
  { status: null, label: "Όλοι" },
  { status: "active", label: "Ενεργοί" },
  { status: "candidate", label: "Υποψήφιοι" },
  { status: "inactive", label: "Ανενεργοί" },
];

const RULES: Readonly<Record<ClientStatus | "all", string>> = {
  all: "Η κατάσταση βγαίνει μόνη της από τις Συμφωνίες: δεν αλλάζει με το χέρι.",
  active: "Ενεργοί: έχουν Συμφωνία σε ισχύ ή ανοιχτή Παραγωγή.",
  candidate:
    "Υποψήφιοι: ήρθαν από τη φόρμα ή από τηλέφωνο και δεν έχουν υπογράψει ακόμα Συμφωνία.",
  inactive:
    "Ανενεργοί: είχαν Συμφωνία που έληξε. Καλή στιγμή για να τους ξαναμιλήσεις.",
};

interface StatusTabsProps {
  rows: readonly B1Row[];
  query: string;
  filters: B1Filters;
}

// Ο αριθμός κάθε καρτέλας μετρά με τα υπόλοιπα φίλτρα όπως είναι, ώστε να συμφωνεί με ό,τι θα δεις αν την πατήσεις.
const countOf = (
  rows: readonly B1Row[],
  filters: B1Filters,
  status: ClientStatus | null,
): number => applyB1Filters(rows, { ...filters, status }).length;

export function StatusTabs({ rows, query, filters }: StatusTabsProps) {
  return (
    <>
      <nav className="tabs b1-tabs" aria-label="Κατάσταση Πελατών">
        {TABS.map((tab) => (
          <Link
            key={tab.label}
            className="tab"
            href={b1Href(query, { ...filters, status: tab.status })}
            aria-current={filters.status === tab.status ? "page" : undefined}
          >
            {tab.label}{" "}
            <span className="b1-count">
              {countOf(rows, filters, tab.status)}
            </span>
          </Link>
        ))}
      </nav>
      <p className="b1-rule">{RULES[filters.status ?? "all"]}</p>
    </>
  );
}
