import { createClient } from "@supabase/supabase-js";
import type { Konfiguracija } from "../konfiguracija.js";
import { napakaBaze } from "./napakeBaze.js";


export interface VlogaPoImenu {
  ime: string;
  vir: "politik" | "podjetnik";
  opis: string;
}

export interface NajdenPodjetnik {
  id: number;
  polno_ime: string;
  vloga: "ustanovitelj" | "zastopnik";
  funkcija: string | null;
  podjetje: string | null;
}

export interface Ustanovitelj {
  maticna_stevilka: number;
  polno_ime: string;
}

export interface PodjetnikPoId {
  id: number;
  vloga: "ustanovitelj" | "zastopnik";
  funkcija: string | null;
  podjetje: string | null;
}

export interface Register {
  vlogePoImenu(imena: string[]): Promise<VlogaPoImenu[]>;
  isciPodjetnike(niz: string, meja: number): Promise<NajdenPodjetnik[]>;
  ustanoviteljiPodjetij(maticne: number[]): Promise<Ustanovitelj[]>;
  podjetnikiPoId(ids: number[]): Promise<PodjetnikPoId[]>;
}

export function ustvariRegister(konfiguracija: Konfiguracija): Register {
  const odjemalec = createClient(konfiguracija.SUPABASE_URL, konfiguracija.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const gold = odjemalec.schema("gold");

  async function klici<T>(funkcija: string, argumenti: Record<string, unknown>): Promise<T[]> {
    const { data, error } = await gold.rpc(funkcija, argumenti);
    if (error) throw napakaBaze(error, "Register");
    return (data ?? []) as T[];
  }

  return {
    vlogePoImenu: (imena) => klici<VlogaPoImenu>("vloge_po_imenu", { imena }),
    isciPodjetnike: (niz, meja) => klici<NajdenPodjetnik>("isci_podjetnike", { niz, meja }),
    ustanoviteljiPodjetij: (maticne) => klici<Ustanovitelj>("ustanovitelji_podjetij", { maticne }),
    podjetnikiPoId: (ids) => klici<PodjetnikPoId>("podjetniki_po_id", { ids }),
  };
}