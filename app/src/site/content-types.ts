// Το σχήμα του περιεχομένου που διαβάζει η Ιστοσελίδα (website_home / website_work του #290).
// Μένει εδώ μέχρι να μπει το module website· τότε τα imports γυρίζουν στο @/modules/website.
export type SiteGraphic = "motion" | "play" | "rec" | "flash" | "pattern" | "write";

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
  caption: string;
  webm: string;
  mp4: string;
  poster: string;
  alt: string;
}

// Χωρίς εικόνα το όνομα γράφεται ως κείμενο. displayWidth = το --w του h34 που ισορροπεί το οπτικό βάρος.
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
  description: string | null;
  summary: string | null;
  lead: string;
  shootDate: string | null;
  cover: { key: string; mobileKey: string | null; alt: string; caption: string };
  brief: string | null;
  shoot: string | null;
  results: string[] | null;
  gallery: { key: string; alt: string }[];
  bts: SiteWorkMedia[];
  next: { slug: string; clientName: string } | null;
}
