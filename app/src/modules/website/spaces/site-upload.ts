"use client";

import { createClient } from "@supabase/supabase-js";

import { requestSiteUpload } from "../actions-entries";
import type { UploadPurpose, WebsiteResult } from "../types";

// Ανέβασμα από τον browser: η βάση δίνει τυχαία διαδρομή, ο server signed upload URL, και το αρχείο πάει απευθείας στο
// Storage (όριο Vercel 4,5 MB). Επιστρέφει το κλειδί που αποθηκεύεται στην καταχώριση.

const UPLOAD_FAILED_TEXT = "Το αρχείο δεν ανέβηκε. Δοκίμασε ξανά.";

export async function uploadSiteFile(
  purpose: UploadPurpose,
  file: File,
): Promise<WebsiteResult<string>> {
  const ticket = await requestSiteUpload({
    purpose,
    mime: file.type,
    size: file.size,
  });
  if (!ticket.ok) return ticket;
  const { url, key, bucket, path, token } = ticket.data;
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const { error } = await client.storage
    .from(bucket)
    .uploadToSignedUrl(path, token, file, { contentType: file.type });
  return error
    ? { ok: false, error: UPLOAD_FAILED_TEXT }
    : { ok: true, data: path };
}

// Οι διαστάσεις μιας εικόνας, διαβασμένες στον browser (για τα λογότυπα). null αν δεν διαβάζεται.
export function readImageSize(
  file: File,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    image.src = url;
  });
}
