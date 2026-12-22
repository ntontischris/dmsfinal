// Η πλοήγηση της εφαρμογής: ενότητες με τα modules τους. Κάθε module προσθέτει εδώ τις οθόνες του όταν χτιστεί.
// Το Kit (/app/kit, κατάλογος components) δεν είναι στο μενού: ανοίγει μόνο με τη διεύθυνσή του.
// Ο κωδικός είναι αυτός του Blueprint (κεφ. 8), για να αντιστοιχίζεται με το prototype.
// `requires`: ένα Δικαίωμα (ή περισσότερα, αρκεί ένα)· «owner» για ό,τι κάνει μόνο ο Ιδιοκτήτης· «team» για Χρήστη ομάδας· «client» για Χρήστη πελάτη.

export interface NavItem {
  code: string;
  label: string;
  href: string;
  // Ένα Δικαίωμα, ή περισσότερα (αρκεί ένα). «owner» = μόνο Ιδιοκτήτης.
  requires?: string | readonly string[];
  // Μόνο στη νέα εμφάνιση (μενού προφίλ): η παλιά δεν έχει αυτή την οθόνη.
  isSpacesOnly?: boolean;
}

export interface NavSection {
  title: string;
  items: readonly NavItem[];
}

export const NAV: readonly NavSection[] = [
  {
    title: "Κοινά",
    items: [
      { code: "A1", label: "Σήμερα", href: "/app" },
      {
        code: "A2",
        label: "Ειδοποιήσεις",
        href: "/app/notifications",
        requires: ["team", "client"],
      },
      {
        code: "A5",
        label: "Ημερολόγιο",
        href: "/app/calendar",
        requires: ["team", "client"],
      },
      {
        code: "A7",
        label: "Διαγραφές από το Google",
        href: "/app/calendar/google-deletions",
        requires: "calendar.google",
      },
    ],
  },
  {
    title: "Επικοινωνία",
    items: [
      {
        code: "J1",
        label: "Εισερχόμενα",
        href: "/app/messages",
        requires: "messages.chat",
      },
    ],
  },
  {
    title: "Γνώση",
    items: [
      {
        code: "A8",
        label: "Γνώση",
        href: "/app/knowledge",
        requires: ["team", "client"],
      },
      {
        code: "L1",
        label: "Διαχείριση Γνώσης",
        href: "/app/knowledge/manage",
        requires: "knowledge.manage",
      },
    ],
  },
  {
    title: "Πελάτες και Πωλήσεις",
    items: [
      {
        code: "B1",
        label: "Πελάτες",
        href: "/app/clients",
        requires: "clients.view",
      },
      {
        code: "B3",
        label: "Pipeline Ευκαιριών",
        href: "/app/pipeline",
        requires: "clients.manage",
      },
      {
        code: "B5",
        label: "Χωρίς υπεύθυνο",
        href: "/app/unassigned",
        requires: "clients.transfer",
      },
      {
        code: "B6",
        label: "Πιθανά διπλά",
        href: "/app/clients/duplicates",
        requires: "clients.merge",
      },
    ],
  },
  {
    title: "Κατάλογος",
    items: [
      {
        code: "C1",
        label: "Κατάλογος",
        href: "/app/catalogue",
        requires: "catalogue.view",
      },
    ],
  },
  {
    title: "Συμφωνίες",
    items: [
      {
        code: "D1",
        label: "Συμφωνίες",
        href: "/app/agreements",
        requires: ["agreements.view", "c.agreements"],
      },
      {
        code: "D4",
        label: "Προτάσεις προς έγκριση",
        href: "/app/agreements/approvals",
        requires: "agreements.deviate",
      },
    ],
  },
  {
    title: "Παραγωγές",
    items: [
      {
        code: "G1",
        label: "Παραγωγές",
        href: "/app/productions",
        requires: ["productions.manage", "c.productions", "c.approve"],
      },
      {
        code: "H1",
        label: "Παραδοτέα",
        href: "/app/deliverables",
        requires: [
          "deliverables.work",
          "deliverables.review",
          "c.productions",
          "c.approve",
        ],
      },
      {
        code: "G4",
        label: "Οι εργασίες μου",
        href: "/app/tasks",
        requires: "team",
      },
      {
        code: "G3",
        label: "Κόστος και ώρες",
        href: "/app/productions/costs",
        requires: "finance.cost",
      },
    ],
  },
  {
    title: "Οικονομικά",
    items: [
      {
        code: "I1",
        label: "Προς τιμολόγηση",
        href: "/app/finance/to-invoice",
        requires: "finance.view",
      },
      {
        code: "I2",
        label: "Τιμολόγια",
        href: "/app/finance/invoices",
        requires: "finance.view",
      },
      {
        code: "I4",
        label: "Εισπράξεις",
        href: "/app/finance/receipts",
        requires: "finance.view",
      },
      {
        code: "I5",
        label: "Καρτέλα Πελάτη",
        href: "/app/finance/ledger",
        requires: "finance.view",
      },
      {
        code: "I6",
        isSpacesOnly: true,
        label: "Έξοδα και Κόστος ώρας",
        href: "/app/finance/expenses",
        requires: "finance.cost",
      },
      {
        code: "I7",
        isSpacesOnly: true,
        label: "Κερδοφορία",
        href: "/app/finance/profitability",
        requires: "finance.cost",
      },
    ],
  },
  {
    title: "Αναφορές",
    items: [
      {
        code: "M1",
        label: "Αναφορές",
        href: "/app/reports",
        requires: "reports.view",
      },
    ],
  },
  {
    title: "Γυρίσματα",
    items: [
      {
        code: "E1",
        label: "Γυρίσματα",
        href: "/app/filming",
        requires: ["filming.view", "c.book"],
      },
      { code: "E5", label: "Κράτηση", href: "/app/book", requires: "c.book" },
      {
        code: "E2",
        label: "Ουρά έγκρισης",
        href: "/app/filming/queue",
        requires: "filming.approve",
      },
      {
        code: "E6",
        label: "Τα Γυρίσματά μου",
        href: "/app/filming/mine",
        requires: "filming.view",
      },
      {
        code: "E7",
        label: "Πρότυπα Συνεργείου",
        href: "/app/filming/crew-templates",
        requires: "filming.crew",
      },
    ],
  },
  {
    title: "Εξοπλισμός",
    items: [
      {
        code: "F1",
        label: "Εξοπλισμός",
        href: "/app/equipment",
        requires: "equipment.view",
      },
      {
        code: "F3",
        label: "Πρότυπα εξοπλισμού",
        href: "/app/equipment/templates",
        requires: "equipment.view",
      },
    ],
  },
  {
    title: "Ομάδα και Πρόσβαση",
    items: [
      {
        code: "N1",
        label: "Ομάδα",
        href: "/app/team",
        requires: "access.team",
      },
      {
        code: "N4",
        label: "Ρόλοι και Δικαιώματα",
        href: "/app/team/roles",
        requires: "owner",
      },
    ],
  },
  {
    title: "Προφίλ",
    items: [
      {
        code: "A3",
        isSpacesOnly: true,
        label: "Προφίλ και προτιμήσεις",
        href: "/app/settings/profile",
        requires: ["team", "client"],
      },
      {
        code: "A4",
        isSpacesOnly: true,
        label: "Εναλλαγή Πελάτη",
        href: "/app/settings/switch-client",
        requires: "client",
      },
    ],
  },
  {
    title: "Ο Πελάτης μου",
    items: [
      {
        code: "N3",
        label: "Συνάδελφοι",
        href: "/app/colleagues",
        requires: "c.colleagues",
      },
      {
        code: "J3",
        label: "Μηνύματα",
        href: "/app/messages",
        requires: "c.chatRead",
      },
      {
        code: "I5",
        label: "Οικονομικά",
        href: "/app/finance/ledger",
        requires: "c.finance",
      },
      {
        code: "I2",
        label: "Τιμολόγια",
        href: "/app/finance/invoices",
        requires: "c.finance",
      },
    ],
  },
  {
    title: "Ρυθμίσεις",
    items: [
      {
        code: "O1",
        label: "Ρυθμίσεις",
        href: "/app/settings/company",
        requires: "settings.manage",
      },
      {
        code: "O2",
        label: "Ρυθμίσεις Πωλήσεων",
        href: "/app/settings/sales",
        requires: "settings.manage",
      },
      {
        code: "O3",
        label: "Ρυθμίσεις Συμφωνιών",
        href: "/app/settings/agreements",
        requires: "settings.manage",
      },
      {
        code: "O4",
        label: "Ρυθμίσεις Γυρισμάτων",
        href: "/app/settings/filming",
        requires: "settings.manage",
      },
      {
        code: "O5",
        label: "Ρυθμίσεις Παραδοτέων",
        href: "/app/settings/deliverables",
        requires: "settings.manage",
      },
      {
        code: "O9",
        label: "Ρυθμίσεις Μηνυμάτων",
        href: "/app/settings/messages",
        requires: "settings.manage",
      },
      {
        code: "O6",
        label: "Ρυθμίσεις Οικονομικών",
        href: "/app/settings/finance",
        requires: "finance.cost",
      },
      {
        code: "K1",
        label: "Αυτοματισμοί",
        href: "/app/settings/automations",
        requires: "automations.manage",
      },
      {
        code: "O7",
        label: "Έλεγχος ετοιμότητας",
        href: "/app/settings/readiness",
        requires: "settings.manage",
      },
      {
        code: "K3",
        label: "Ιστορικό αποστολών",
        href: "/app/settings/sends",
        requires: ["automations.manage", "health.view"],
      },
      {
        code: "O8",
        label: "Ενσωματώσεις",
        href: "/app/settings/integrations",
        requires: "owner",
      },
    ],
  },
  {
    title: "Ιστοσελίδα",
    // Το περιεχόμενο της Ιστοσελίδας (ADR 0013): Τομείς (Q1), με καρτέλες προς Δουλειές, λογότυπα και Ομάδα.
    items: [
      {
        code: "Q1",
        label: "Ιστοσελίδα",
        href: "/app/website/sectors",
        requires: "website.manage",
      },
    ],
  },
  {
    title: "Διατομεακά",
    items: [
      {
        code: "P1",
        label: "Ίχνος ενεργειών",
        href: "/app/audit",
        requires: "audit.view",
      },
      {
        code: "P2",
        label: "Υγεία συστήματος",
        href: "/app/health",
        requires: "health.view",
      },
    ],
  },
];

// Μόνο οι οθόνες που επιτρέπονται, και μόνο οι ενότητες που έχουν κάτι.
const requirementsOf = (
  requires: string | readonly string[],
): readonly string[] => (typeof requires === "string" ? [requires] : requires);

export const visibleNav = (
  allows: (requirement: string) => boolean,
): NavSection[] =>
  NAV.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.requires || requirementsOf(item.requires).some(allows),
    ),
  })).filter((section) => section.items.length > 0);

