import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Konfiguracija } from "../konfiguracija.js";

export type OdjemalecUporabnika = (zeton: string | null) => SupabaseClient;

export function ustvariOdjemalcaUporabnika(konfiguracija: Konfiguracija): OdjemalecUporabnika {
  return (zeton) =>
    createClient(konfiguracija.SUPABASE_URL, konfiguracija.SUPABASE_ANON_KEY, {
      accessToken: async () => zeton,
    });
}