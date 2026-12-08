import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KLJUC = import.meta.env.VITE_SUPABASE_ANON_KEY;

let odjemalec: SupabaseClient | null = null;

export function pridobiSupabase(): SupabaseClient {
  if (odjemalec) return odjemalec;

  if (!SUPABASE_URL || !SUPABASE_KLJUC) {
    throw new Error(
      "Manjka Supabase konfiguracija"
    );
  }

  odjemalec = createClient(SUPABASE_URL, SUPABASE_KLJUC);

  return odjemalec;
}