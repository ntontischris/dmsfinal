import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { createSupabase } from "@/lib/supabase/server";

import type { WebsiteResult } from "./types";

// Κοινά βοηθητικά των ενεργειών Διαχείρισης. Δεν είναι αρχείο "use server": εξάγει και σταθερές.

export const UNCONFIGURED_TEXT = "Η βάση δεν έχει συνδεθεί ακόμα.";
export const NOT_SAVED_TEXT = "Η αλλαγή δεν αποθηκεύτηκε. Δοκίμασε ξανά.";

// Ο κανόνας της βάσης (P0001) γράφεται ήδη στα ελληνικά και δείχνεται όπως είναι· τα υπόλοιπα μεταφράζονται εδώ.
export const messageOf = (error: {
  code?: string;
  message: string;
}): string => {
  if (error.code === "P0001") return error.message;
  if (error.code === "42501")
    return "Δεν έχεις Δικαίωμα για αυτή την ενέργεια.";
  if (error.code === "23514")
    return "Μια τιμή δεν είναι έγκυρη. Έλεγξε τα πεδία.";
  console.error("website", error.message);
  return NOT_SAVED_TEXT;
};

export const failWith = (error: z.ZodError): { ok: false; error: string } => ({
  ok: false,
  error: error.issues[0]?.message ?? "Έλεγξε τα πεδία.",
});

// Μία κλήση RPC με τη συνεδρία του Χρήστη: η βάση αποφασίζει το Δικαίωμα, εδώ μεταφράζεται η άρνηση.
export async function callRpc(
  name: string,
  args: Record<string, unknown>,
): Promise<WebsiteResult<unknown>> {
  const supabase = await createSupabase();
  if (!supabase) return { ok: false, error: UNCONFIGURED_TEXT };
  const { data, error } = await supabase.rpc(name, args);
  if (error) return { ok: false, error: messageOf(error) };
  return { ok: true, data };
}

// Μετά από κάθε αλλαγή: φρεσκάρει το site και τις οθόνες Διαχείρισης.
export const refreshSite = (): void => revalidatePath("/", "layout");
