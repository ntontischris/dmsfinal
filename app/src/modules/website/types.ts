// Το περιεχόμενο της Ιστοσελίδας (ADR 0013). Οι δημόσιοι τύποι έχουν ακριβώς το σχήμα των public.website_home() και
// public.website_work(slug)· τα κλειδιά (key) είναι διαδρομές στο δημόσιο bucket «site».

export type SiteGraphic =
  "motion" | "play" | "rec" | "flash" | "pattern" | "write";

export interface SiteSector {
  slug: string;
  name: string;
  intro: string;
  graphic: SiteGraphic;
}

export interface SiteWorkCard {
  slug: string;
  clientName: string;
  industry: string;
  services: string;
  summary: string | null;
  isFeatured: boolean;
  hasStory: boolean;
  card: { key: string; alt: string; position: string | null };
}

export interface SiteReel {
  slug: string;
  clientName: string;
  caption: string | null;
  webm: string | null;
  mp4: string;
  poster: string;
  alt: string;
}

// Χωρίς εικόνα (image null) το λογότυπο φαίνεται ως κείμενο με το όνομα.
export interface SiteLogo {
  name: string;
  image: string | null;
  width: number | null;
  height: number | null;
  displayWidth: number | null;
}

export interface SitePerson {
  name: string;
  title: string;
  photo: string;
  focus: string | null;
  isWide: boolean;
}

export interface SiteHome {
  sectors: SiteSector[];
  works: SiteWorkCard[];
  reels: SiteReel[];
  logos: SiteLogo[];
  team: SitePerson[];
}

export interface SiteGalleryImage {
  key: string;
  alt: string;
}

// Ένα μέσο του backstage: εικόνα, ή βίντεο (key = webm) με mp4 και poster.
export interface SiteWorkMedia {
  kind: "image" | "video";
  key: string;
  mp4: string | null;
  poster: string | null;
  alt: string;
}

export interface SiteWork {
  slug: string;
  clientName: string;
  industry: string;
  services: string;
  deeds: string[];
  summary: string | null;
  lead: string;
  description: string | null;
  shootDate: string | null; // YYYY-MM-DD
  cover: {
    key: string;
    mobileKey: string | null;
    alt: string;
    caption: string | null;
  };
  brief: string | null;
  shoot: string | null;
  results: string[] | null; // null = εκκρεμούν
  gallery: SiteGalleryImage[];
  bts: SiteWorkMedia[];
  next: { slug: string; clientName: string } | null;
}

// ───────────── Διαχείριση (public.website_manage_list) ─────────────

export type WebsiteEntryKind = "sector" | "work" | "logo" | "team";
export type ConsentSubject = "work" | "logo" | "team";
export type ConsentAction = "given" | "revoked";
export type UploadPurpose = "image" | "video" | "consent";

export interface ConsentEntry {
  id: string;
  action: ConsentAction;
  givenOn: string;
  how: string;
  hasAttachment: boolean;
  createdAt: string;
  recordedByName: string | null;
}

export interface ConsentState {
  isGiven: boolean;
  history: ConsentEntry[];
}

interface ManagedEntry {
  id: string;
  isShown: boolean;
  sortOrder: number;
  updatedAt: string;
  updatedByName: string | null;
}

export interface ManagedSector extends ManagedEntry {
  slug: string;
  nameEl: string;
  nameEn: string | null;
  introEl: string;
  introEn: string | null;
  graphic: SiteGraphic;
  itemIds: string[];
}

export interface ManagedWorkMedia {
  id: string;
  section: "gallery" | "bts";
  kind: "image" | "video";
  key: string;
  mp4Key: string | null;
  posterKey: string | null;
  altEl: string;
  sortOrder: number;
}

export interface ManagedWork extends ManagedEntry {
  slug: string;
  clientName: string;
  clientId: string | null;
  isOwnProduction: boolean;
  isFeatured: boolean;
  industryEl: string;
  servicesEl: string;
  deedsEl: string[] | null;
  summaryEl: string | null;
  summaryEn: string | null;
  leadEl: string | null;
  leadEn: string | null;
  descriptionEl: string | null;
  shootDate: string | null;
  cardImageKey: string;
  cardImageAltEl: string;
  cardImagePosition: string | null;
  coverKey: string | null;
  coverMobileKey: string | null;
  coverAltEl: string | null;
  coverCaptionEl: string | null;
  briefEl: string | null;
  briefEn: string | null;
  shootEl: string | null;
  shootEn: string | null;
  resultsEl: string[] | null;
  reelWebmKey: string | null;
  reelMp4Key: string | null;
  reelPosterKey: string | null;
  reelAltEl: string | null;
  reelCaption: string | null;
  isInHero: boolean;
  heroOrder: number | null;
  videoHost: "vimeo" | "youtube" | null;
  videoUrl: string | null;
  sectorIds: string[];
  media: ManagedWorkMedia[];
  consent: ConsentState;
}

export interface ManagedLogo extends ManagedEntry {
  clientName: string;
  clientId: string | null;
  imageKey: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  displayWidth: number | null;
  consent: ConsentState;
}

export interface ManagedPerson extends ManagedEntry {
  userId: string | null;
  name: string;
  nameEn: string | null;
  titleEl: string;
  titleEn: string | null;
  photoKey: string;
  focus: string | null;
  isWide: boolean;
  consent: ConsentState;
}

export interface WebsiteManage {
  sectors: ManagedSector[];
  works: ManagedWork[];
  logos: ManagedLogo[];
  team: ManagedPerson[];
  catalogue: { id: string; kind: "package" | "service"; name: string }[];
  teamUsers: { userId: string; name: string }[];
}

// Η απάντηση κάθε ενέργειας Διαχείρισης.
export type WebsiteResult<T = null> =
  { ok: true; data: T } | { ok: false; error: string };

export interface UploadTicket {
  bucket: "site" | "site-consents";
  path: string;
  token: string;
  url: string;
  key: string;
}
