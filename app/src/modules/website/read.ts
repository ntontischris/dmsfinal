import { createClient } from "@supabase/supabase-js";

import { supabaseConfig } from "@/lib/supabase/config";

// Ανώνυμος client για τη δημόσια ανάγνωση: χωρίς συνεδρία και cookies, ώστε οι σελίδες του site να μένουν στατικές.
export function createPublicSupabase() {
  const config = supabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

// Ένα RPC που ποτέ δεν σκάει: σφάλμα δικτύου, βάσης ή σχήματος γράφεται στο log του server και δίνει null.
export async function safeRpc<T>(
  label: string,
  call: () => PromiseLike<{ data: unknown; error: { message: string } | null }>,
  parse: (data: unknown) => T,
): Promise<T | null> {
  try {
    const { data, error } = await call();
    if (error) {
      console.error(`${label}:`, error.message);
      return null;
    }
    return parse(data);
  } catch (error) {
    console.error(`${label}:`, error instanceof Error ? error.name : "unknown");
    return null;
  }
}
