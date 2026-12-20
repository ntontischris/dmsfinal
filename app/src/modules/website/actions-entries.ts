"use server";

import { supabaseConfig } from "@/lib/supabase/config";

import {
  callRpc,
  failWith,
  refreshSite,
  UNCONFIGURED_TEXT,
} from "./action-support";
import {
  consentInputSchema,
  consentRefSchema,
  deleteInputSchema,
  reorderInputSchema,
  shownInputSchema,
  uploadRequestSchema,
} from "./schemas-input";
import { removedSchema, slotSchema } from "./schemas-manage";
import type { UploadTicket, WebsiteResult } from "./types";
import {
  createUploadToken,
  removeSiteFiles,
  signedConsentUrl,
} from "./website-storage";

// Κοινές ενέργειες για Τομείς, Δουλειές, λογότυπα και Ομάδα, η Συναίνεση δημοσίευσης και το ανέβασμα αρχείων.

const UPLOAD_UNAVAILABLE_TEXT =
  "Η αποθήκευση αρχείων δεν είναι διαθέσιμη. Δοκίμασε ξανά σε λίγο.";
const done = (): WebsiteResult => {
  refreshSite();
  return { ok: true, data: null };
};

// «Φαίνεται στην Ιστοσελίδα». Χωρίς Συναίνεση η βάση αρνείται το «ναι».
export async function setShown(input: unknown): Promise<WebsiteResult> {
  const parsed = shownInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const { kind, id, isShown } = parsed.data;
  const outcome = await callRpc("website_set_shown", {
    p_kind: kind,
    p_id: id,
    p_shown: isShown,
  });
  return outcome.ok ? done() : outcome;
}

export async function moveEntry(input: unknown): Promise<WebsiteResult> {
  const parsed = reorderInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const { kind, id, direction } = parsed.data;
  const outcome = await callRpc("website_reorder", {
    p_kind: kind,
    p_id: id,
    p_direction: direction,
  });
  return outcome.ok ? done() : outcome;
}

export async function deleteEntry(input: unknown): Promise<WebsiteResult> {
  const parsed = deleteInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const outcome = await callRpc("website_delete", {
    p_kind: parsed.data.kind,
    p_id: parsed.data.id,
  });
  if (!outcome.ok) return outcome;
  const removed = removedSchema.safeParse(outcome.data);
  if (removed.success) await removeSiteFiles(removed.data.removedKeys);
  return done();
}

// Συναίνεση δημοσίευσης: «δόθηκε» ή «ανακλήθηκε». Η ανάκληση κατεβάζει αμέσως την καταχώριση.
export async function recordConsent(input: unknown): Promise<WebsiteResult> {
  const parsed = consentInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const { kind, id, action, givenOn, how, attachmentKey } = parsed.data;
  const outcome = await callRpc("website_consent_record", {
    p_kind: kind,
    p_id: id,
    p_action: action,
    p_given_on: givenOn,
    p_how: how,
    p_attachment_key: attachmentKey,
  });
  return outcome.ok ? done() : outcome;
}

// Σύνδεσμος 60″ για το συνημμένο μιας Συναίνεσης· null αν δεν έχει.
export async function getConsentAttachmentLink(
  input: unknown,
): Promise<WebsiteResult<string | null>> {
  const parsed = consentRefSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const outcome = await callRpc("website_consent_attachment", {
    p_consent: parsed.data.consentId,
  });
  if (!outcome.ok) return outcome;
  if (typeof outcome.data !== "string") return { ok: true, data: null };
  return { ok: true, data: await signedConsentUrl(outcome.data) };
}

// Άδεια ανεβάσματος: η βάση ελέγχει Δικαίωμα, τύπο και μέγεθος και δίνει τυχαία διαδρομή· ο server φτιάχνει signed
// upload URL και το αρχείο ανεβαίνει απευθείας από τον browser.
export async function requestSiteUpload(
  input: unknown,
): Promise<WebsiteResult<UploadTicket>> {
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const connection = supabaseConfig();
  if (!connection) return { ok: false, error: UNCONFIGURED_TEXT };
  const { purpose, mime, size } = parsed.data;
  const outcome = await callRpc("website_upload_slot", {
    p_purpose: purpose,
    p_mime: mime,
    p_size: size,
  });
  if (!outcome.ok) return outcome;
  const slot = slotSchema.safeParse(outcome.data);
  if (!slot.success) return { ok: false, error: UPLOAD_UNAVAILABLE_TEXT };
  const token = await createUploadToken(slot.data.bucket, slot.data.path);
  if (!token) return { ok: false, error: UPLOAD_UNAVAILABLE_TEXT };
  return {
    ok: true,
    data: { ...slot.data, token, url: connection.url, key: connection.key },
  };
}
