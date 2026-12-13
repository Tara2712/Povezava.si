import { createClient } from "@supabase/supabase-js";
import type { Konfiguracija } from "../konfiguracija.js";


export interface VlogaPoImenu {
  ime: string;
  vir: "politik" | "podjetnik";
  opis: string;
}

export interface Register {
  vlogePoImenu(imena: string[]): Promise<VlogaPoImenu[]>;
}

export function ustvariRegister(konfiguracija: Konfiguracija): Register {
  const odjemalec = createClient(konfiguracija.SUPABASE_URL, konfiguracija.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const gold = odjemalec.schema("gold");

  return {
    async vlogePoImenu(imena) {
      const { data, error } = await gold.rpc("vloge_po_imenu", { imena });
      if (error) {
        throw new Error("Branje vlog iz registra ni uspelo.", { cause: error });
      }
      return (data ?? []) as VlogaPoImenu[];
    },
  };
}