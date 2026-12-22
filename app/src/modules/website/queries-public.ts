import { emptySiteHome } from "./helpers";
import { createPublicSupabase, safeRpc } from "./read";
import {
  siteHomeSchema,
  siteWorkOrNullSchema,
  siteWorkSlugsSchema,
} from "./schemas-public";
import type { SiteHome, SiteWork } from "./types";

// Η δημόσια ανάγνωση της Ιστοσελίδας. Το site δεν σκάει ποτέ: χωρίς βάση ή με σφάλμα δείχνει κενό περιεχόμενο.

export async function getSiteHome(): Promise<SiteHome> {
  const client = createPublicSupabase();
  if (!client) return emptySiteHome();
  const home = await safeRpc(
    "getSiteHome",
    () => client.rpc("website_home"),
    (data) => siteHomeSchema.parse(data),
  );
  return home ?? emptySiteHome();
}

// null = δεν υπάρχει δημοσιευμένο case study με αυτή τη διεύθυνση (ή η βάση δεν απάντησε).
export async function getSiteWork(slug: string): Promise<SiteWork | null> {
  const client = createPublicSupabase();
  if (!client) return null;
  return safeRpc(
    "getSiteWork",
    () => client.rpc("website_work", { p_slug: slug }),
    (data) => siteWorkOrNullSchema.parse(data),
  );
}

export async function getSiteWorkSlugs(): Promise<string[]> {
  const client = createPublicSupabase();
  if (!client) return [];
  const slugs = await safeRpc(
    "getSiteWorkSlugs",
    () => client.rpc("website_work_slugs"),
    (data) => siteWorkSlugsSchema.parse(data),
  );
  return slugs ?? [];
}
