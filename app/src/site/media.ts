// Τα μέσα του site (φωτογραφίες, βίντεο) ζουν στο bucket «site» του Supabase Storage, όχι στο repo, που είναι public
// (#289, Δ3). Το SITE_MEDIA_URL αλλάζει τη βάση, π.χ. σε τοπικό server για έλεγχο.
const mediaBase = (): string =>
  process.env.SITE_MEDIA_URL ?? `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/site`;

export const siteMedia = (key: string): string => `${mediaBase()}/${key}`;
