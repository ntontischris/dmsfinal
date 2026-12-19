import { createSupabase } from "@/lib/supabase/server";

import { safeRpc } from "./read";
import { websiteManageSchema } from "./schemas-manage";
import type { WebsiteManage } from "./types";

// Η Διαχείριση της Ιστοσελίδας: όλα, και τα κρυφά. null = χωρίς Δικαίωμα, χωρίς βάση ή σφάλμα (γράφεται στο log).
export async function getWebsiteManage(): Promise<WebsiteManage | null> {
  const supabase = await createSupabase();
  if (!supabase) return null;
  return safeRpc(
    "getWebsiteManage",
    () => supabase.rpc("website_manage_list"),
    (data) => websiteManageSchema.parse(data),
  );
}
