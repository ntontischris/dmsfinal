import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import { CONSENT_BUCKET, SITE_BUCKET } from "./helpers";

// Τα buckets της Ιστοσελίδας. Καμία policy στο storage.objects: γράφει και σβήνει μόνο ο server, για διαδρομές που έδωσε
// η βάση αφού έλεγξε το website.manage. Το αρχείο ανεβαίνει από τον browser με signed upload URL (όριο Vercel 4,5 MB).

const SIGNED_URL_SECONDS = 60;

export type SiteBucket = typeof SITE_BUCKET | typeof CONSENT_BUCKET;

export async function createUploadToken(
  bucket: SiteBucket,
  path: string,
): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(path);
  if (error || !data) {
    console.error("website createUploadToken", error?.message);
    return null;
  }
  return data.token;
}

// Μετά από επιτυχή αντικατάσταση ή διαγραφή. Αποτυχία καταγράφεται μόνο: η βάση δεν δείχνει πια τα αρχεία.
export async function removeSiteFiles(keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  const admin = createAdminClient();
  if (!admin) return;
  const { error } = await admin.storage.from(SITE_BUCKET).remove([...keys]);
  if (error) console.error("website removeSiteFiles", error.message);
}

// Σύνδεσμος 60″ για το ιδιωτικό συνημμένο μιας Συναίνεσης.
export async function signedConsentUrl(key: string): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.storage
    .from(CONSENT_BUCKET)
    .createSignedUrl(key, SIGNED_URL_SECONDS);
  if (error || !data) return null;
  return data.signedUrl;
}
