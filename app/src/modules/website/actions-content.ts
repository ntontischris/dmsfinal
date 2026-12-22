"use server";

import {
  callRpc,
  failWith,
  NOT_SAVED_TEXT,
  refreshSite,
} from "./action-support";
import {
  logoInputSchema,
  mediaInputSchema,
  sectorInputSchema,
  teamInputSchema,
  workInputSchema,
} from "./schemas-input";
import { removedSchema, savedSchema } from "./schemas-manage";
import type { WebsiteResult } from "./types";
import { removeSiteFiles } from "./website-storage";

// Αποθήκευση Τομέων, Δουλειών (και μέσων), λογοτύπων και καρτών Ομάδας. Κάθε μία είναι ένα RPC· η βάση ελέγχει
// το website.manage και τους κανόνες. Τα αρχεία που δεν χρησιμοποιούνται πια σβήνονται από το Storage.

type Saved = WebsiteResult<{ id: string }>;

async function saveWith(
  rpc: string,
  payload: Record<string, unknown>,
): Promise<Saved> {
  const outcome = await callRpc(rpc, { p: payload });
  if (!outcome.ok) return outcome;
  const saved = savedSchema.safeParse(outcome.data);
  if (!saved.success) return { ok: false, error: NOT_SAVED_TEXT };
  await removeSiteFiles(saved.data.removedKeys);
  refreshSite();
  return { ok: true, data: { id: saved.data.id } };
}

export async function saveSector(input: unknown): Promise<Saved> {
  const parsed = sectorInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  return saveWith("website_sector_save", parsed.data);
}

export async function saveWork(input: unknown): Promise<Saved> {
  const parsed = workInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  return saveWith("website_work_save", parsed.data);
}

export async function saveLogo(input: unknown): Promise<Saved> {
  const parsed = logoInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  return saveWith("website_logo_save", parsed.data);
}

export async function saveTeamCard(input: unknown): Promise<Saved> {
  const parsed = teamInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  return saveWith("website_team_save", parsed.data);
}

// Τα μέσα (gallery, backstage) ενός case study: η λίστα αντικαθιστά την παλιά, με τη σειρά της.
export async function setWorkMedia(input: unknown): Promise<WebsiteResult> {
  const parsed = mediaInputSchema.safeParse(input);
  if (!parsed.success) return failWith(parsed.error);
  const outcome = await callRpc("website_work_set_media", {
    p_work: parsed.data.workId,
    p_media: parsed.data.media,
  });
  if (!outcome.ok) return outcome;
  const removed = removedSchema.safeParse(outcome.data);
  if (removed.success) await removeSiteFiles(removed.data.removedKeys);
  refreshSite();
  return { ok: true, data: null };
}
