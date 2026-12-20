export interface NavLink {
  href: string;
  label: string;
}

// Τα τμήματα της αρχικής, όπως στο μενού του h34.
export const SECTION_LINKS: readonly NavLink[] = [
  { href: "#work", label: "Έργα" },
  { href: "#services", label: "Υπηρεσίες" },
  { href: "#process", label: "Διαδικασία" },
  { href: "#team", label: "Ομάδα" },
];

export const CONTACT_LINK: NavLink = { href: "#contact", label: "Επικοινωνία" };

// Η είσοδος στο DMS· δεν υπάρχει στο h34, ζητήθηκε για τη ζωντανή ιστοσελίδα.
export const LOGIN_LINK: NavLink = { href: "/login", label: "Είσοδος" };

export const SOCIAL_LINKS: readonly NavLink[] = [
  { href: "https://www.instagram.com/devre_media/", label: "Instagram" },
  { href: "https://www.youtube.com/@DevreMedia/", label: "YouTube" },
  { href: "https://www.linkedin.com/company/devre-media/home/", label: "LinkedIn" },
];

export const STUDIO = {
  email: "info@devremedia.com",
  street: "Θεμιστοκλή Σοφούλη 88",
  city: "551 31 Καλαμαριά, Θεσσαλονίκη",
  phoneHref: "tel:+306984592968",
  phoneLabel: "+30 698 459 2968",
} as const;
