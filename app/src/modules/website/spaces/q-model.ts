import type {
  ManagedLogo,
  ManagedPerson,
  ManagedSector,
  ManagedWork,
  UploadPurpose,
  WebsiteEntryKind,
} from "../types";

// Οι κανόνες των οθονών Q1–Q4 χωρίς βάση (prototype `data/website-access.ts`): τι φαίνεται σε ποια γλώσσα, τι λείπει,
// και οι διαδρομές. Καθαρό αρχείο: το διαβάζουν και τα components του browser.

export type PublishStatus =
  "Δεν φαίνεται" | "Φαίνεται στα ελληνικά" | "Φαίνεται και στα αγγλικά";
export type Blocker = "κρυφή" | "χωρίς Συναίνεση" | "χωρίς αγγλικό";

export interface Visibility {
  isShown: boolean;
  isConsentMissing: boolean;
  hasEn: boolean;
}

const blockersOf = (entry: Visibility, lang: "el" | "en"): readonly Blocker[] =>
  [
    !entry.isShown && ("κρυφή" as const),
    entry.isConsentMissing && ("χωρίς Συναίνεση" as const),
    lang === "en" && !entry.hasEn && ("χωρίς αγγλικό" as const),
  ].filter((blocker): blocker is Blocker => blocker !== false);

export const statusOf = (entry: Visibility): PublishStatus =>
  blockersOf(entry, "el").length > 0
    ? "Δεν φαίνεται"
    : blockersOf(entry, "en").length > 0
      ? "Φαίνεται στα ελληνικά"
      : "Φαίνεται και στα αγγλικά";

// «Τι λείπει»: πρώτα ό,τι κρύβει την καταχώριση παντού, μετά ό,τι λείπει μόνο για το /en.
export const reasonOf = (entry: Visibility): string => {
  const el = blockersOf(entry, "el");
  if (el.length > 0) return el.join(", ");
  const en = blockersOf(entry, "en");
  return en.length > 0 ? `στα αγγλικά: ${en.join(", ")}` : "τίποτα δεν λείπει";
};

const has = (value: string | null): boolean =>
  value !== null && value.trim() !== "";

export const sectorVisibility = (sector: ManagedSector): Visibility => ({
  isShown: sector.isShown,
  isConsentMissing: false,
  hasEn: has(sector.nameEn) && has(sector.introEn),
});

// Η δική μας παραγωγή δεν έχει Πελάτη, άρα δεν θέλει Συναίνεση.
export const workVisibility = (work: ManagedWork): Visibility => ({
  isShown: work.isShown,
  isConsentMissing: !work.isOwnProduction && !work.consent.isGiven,
  hasEn: has(work.summaryEn) && (work.leadEl === null || has(work.leadEn)),
});

// Το λογότυπο είναι ίδιο και στις δύο γλώσσες.
export const logoVisibility = (logo: ManagedLogo): Visibility => ({
  isShown: logo.isShown,
  isConsentMissing: !logo.consent.isGiven,
  hasEn: true,
});

export const personVisibility = (person: ManagedPerson): Visibility => ({
  isShown: person.isShown,
  isConsentMissing: !person.consent.isGiven,
  hasEn: has(person.titleEn),
});

export interface QRow extends Visibility {
  id: string;
  name: string;
  sub: string;
  status: PublishStatus;
  reason: string;
}

const rowOf = (
  id: string,
  name: string,
  sub: string,
  visibility: Visibility,
): QRow => ({
  id,
  name,
  sub,
  ...visibility,
  status: statusOf(visibility),
  reason: reasonOf(visibility),
});

export const sectorRow = (sector: ManagedSector): QRow =>
  rowOf(
    sector.id,
    sector.nameEl,
    sector.nameEn ? `EN: ${sector.nameEn}` : "Χωρίς αγγλικό όνομα",
    sectorVisibility(sector),
  );

const workSub = (work: ManagedWork): string =>
  [
    work.isOwnProduction ? "Δική μας παραγωγή" : work.industryEl,
    work.leadEl !== null ? "case study" : null,
    work.isFeatured ? "επιλεγμένη" : null,
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");

export const workRow = (work: ManagedWork): QRow =>
  rowOf(work.id, work.clientName, workSub(work), workVisibility(work));

export const logoRow = (logo: ManagedLogo): QRow =>
  rowOf(
    logo.id,
    logo.clientName,
    logo.imageKey ? "με εικόνα" : "χωρίς εικόνα: φαίνεται ως κείμενο",
    logoVisibility(logo),
  );

export const personRow = (person: ManagedPerson): QRow =>
  rowOf(person.id, person.name, person.titleEl, personVisibility(person));

// ───────────── Διαδρομές ─────────────

export const WEBSITE_TABS: readonly {
  kind: WebsiteEntryKind;
  label: string;
  href: string;
}[] = [
  { kind: "sector", label: "Τομείς", href: "/app/website/sectors" },
  { kind: "work", label: "Δουλειές", href: "/app/website/work" },
  { kind: "logo", label: "Λογότυπα", href: "/app/website/logos" },
  { kind: "team", label: "Ομάδα", href: "/app/website/team" },
];

export const listHref = (kind: WebsiteEntryKind): string =>
  WEBSITE_TABS.find((tab) => tab.kind === kind)?.href ?? "/app/website";

export const itemHref = (kind: WebsiteEntryKind, id: string): string =>
  `${listHref(kind)}?item=${encodeURIComponent(id)}`;

export type ItemParam =
  { kind: "list" } | { kind: "new" } | { kind: "open"; id: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Το `?item=` της διεύθυνσης: «new», ένα id, ή τίποτα (η λίστα).
export const parseItem = (value: string | undefined): ItemParam => {
  if (value === "new") return { kind: "new" };
  if (value !== undefined && UUID.test(value))
    return { kind: "open", id: value };
  return { kind: "list" };
};

// ───────────── Πεδία ─────────────

// Μία γραμμή του textarea = ένα στοιχείο λίστας (π.χ. αποτελέσματα).
export const linesOf = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

export const joinLines = (items: readonly string[] | null): string =>
  (items ?? []).join("\n");

// Η σημερινή μέρα στην Αθήνα (YYYY-MM-DD), για την προεπιλογή της Συναίνεσης.
export const athensDay = (now: Date): string =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Athens" }).format(now);

// Πλάτος προβολής λογοτύπου: ώστε όλα να έχουν το ίδιο ύψος στη λωρίδα αναφορών.
export const LOGO_HEIGHT = 40;
export const suggestDisplayWidth = (width: number, height: number): number =>
  Math.min(1000, Math.max(1, Math.round((width * LOGO_HEIGHT) / height)));

// Ποια άδεια ανεβάσματος ζητά ένα αρχείο του site, από τον τύπο του.
export const sitePurposeOf = (mime: string): UploadPurpose | null =>
  mime.startsWith("image/")
    ? "image"
    : mime.startsWith("video/")
      ? "video"
      : null;

// Μία θέση πάνω ή κάτω μέσα στην ίδια ενότητα (gallery ή backstage)· στην άκρη δεν αλλάζει τίποτα.
export const moveWithin = <T extends { uid: string; section: string }>(
  items: readonly T[],
  uid: string,
  step: -1 | 1,
): T[] => {
  const index = items.findIndex((item) => item.uid === uid);
  if (index < 0) return [...items];
  const peers = items
    .map((item, at) => (item.section === items[index].section ? at : -1))
    .filter((at) => at >= 0);
  const target = peers[peers.indexOf(index) + step];
  if (target === undefined) return [...items];
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};
