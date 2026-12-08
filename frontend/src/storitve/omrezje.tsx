import { pridobiSupabase } from "../supabase";
import type { VrstaVozlisca } from "../podatki/omrezje";

export interface RezultatIskanja {
  id: string;
  ime: string;
  vrsta: VrstaVozlisca;
  podrobnost: string;
}

interface PodjetjeVrstica {
  maticna_stevilka: number;
  popolno_ime: string | null;
  naselje: string | null;
}

interface PolitikVrstica {
  oseba_sifra: string;
  ime: string | null;
  priimek: string | null;
  polno_ime: string | null;
  poslanska_skupina: string | null;
}

const NAJVEC_REZULTATOV = 8;

function pocistiNiz(niz: string): string {
  return niz.replace(/[%_\\,()"]/g, " ").trim();
}

export async function isciPodjetja(niz: string): Promise<RezultatIskanja[]> {
  const iskalniNiz = pocistiNiz(niz);
  if (!iskalniNiz) return [];

  let poizvedba = pridobiSupabase()
    .schema("gold")
    .from("podjetja")
    .select("maticna_stevilka, popolno_ime, naselje");

  poizvedba = /^\d+$/.test(iskalniNiz)
    ? poizvedba.eq("maticna_stevilka", Number(iskalniNiz))
    : poizvedba.ilike("popolno_ime", `%${iskalniNiz}%`);

  const { data, error } = await poizvedba
    .order("popolno_ime")
    .limit(NAJVEC_REZULTATOV);

  if (error) throw error;

  return (data ?? []).map((podjetje: PodjetjeVrstica) => ({
    id: `podjetje-${podjetje.maticna_stevilka}`,
    ime: podjetje.popolno_ime ?? `Podjetje ${podjetje.maticna_stevilka}`,
    vrsta: "podjetje",
    podrobnost: podjetje.naselje
      ? `${podjetje.naselje} · ${podjetje.maticna_stevilka}`
      : String(podjetje.maticna_stevilka),
  }));
}

export async function isciPolitike(niz: string): Promise<RezultatIskanja[]> {
  const iskalniNiz = pocistiNiz(niz);
  if (!iskalniNiz) return [];

  const vzorec = `%${iskalniNiz}%`;

  const { data, error } = await pridobiSupabase()
    .schema("gold")
    .from("politiki")
    .select("oseba_sifra, ime, priimek, polno_ime, poslanska_skupina")
    .or(`polno_ime.ilike.${vzorec},priimek.ilike.${vzorec}`)
    .order("priimek")
    .limit(NAJVEC_REZULTATOV);

  if (error) throw error;

  return (data ?? []).map((politik: PolitikVrstica) => ({
    id: `politik-${politik.oseba_sifra}`,
    ime:
      politik.polno_ime ??
      (`${politik.ime ?? ""} ${politik.priimek ?? ""}`.trim() || politik.oseba_sifra),
    vrsta: "oseba",
    podrobnost: politik.poslanska_skupina ?? "Politik",
  }));
}
