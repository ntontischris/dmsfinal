// Η φόρμα του h34 κρατά τα δικά της ονόματα πεδίων· εδώ γίνονται τα πεδία της φόρμας ενδιαφέροντος (docs/web-form.md).
export const CONTACT_SERVICES = [
  "Short Form (Reels/TikTok/YouTube Shorts)",
  "Corporate Videos",
  "Podcast Production",
  "Event Coverage",
  "Creative Direction & Strategy",
  "Sketch Writing",
] as const;

export const MESSAGE_LIMIT = 2000;

export interface ContactValues {
  name: string;
  company: string;
  email: string;
  services: readonly string[];
  msg: string;
  website: string;
}

export interface WebFormInput {
  contact_name: string;
  contact_email: string;
  name: string;
  message: string;
  website: string;
}

const textOf = (value: FormDataEntryValue | null): string => (typeof value === "string" ? value : "");

export function readContactValues(form: FormData): ContactValues {
  const known = new Set<string>(CONTACT_SERVICES);
  return {
    name: textOf(form.get("name")),
    company: textOf(form.get("company")),
    email: textOf(form.get("email")),
    services: form.getAll("service").map(textOf).filter((service) => known.has(service)),
    msg: textOf(form.get("msg")),
    website: textOf(form.get("website")),
  };
}

// Οι υπηρεσίες πάνε πρώτες στο μήνυμα, και όλο μαζί κόβεται στο όριο της φόρμας ενδιαφέροντος.
export function composeMessage(services: readonly string[], msg: string): string {
  const parts = [services.length > 0 ? `Υπηρεσίες: ${services.join(", ")}` : "", msg.trim()];
  return parts.filter(Boolean).join("\n\n").slice(0, MESSAGE_LIMIT);
}

export function toWebForm(values: ContactValues): WebFormInput {
  return {
    contact_name: values.name,
    contact_email: values.email,
    name: values.company,
    message: composeMessage(values.services, values.msg),
    website: values.website,
  };
}
