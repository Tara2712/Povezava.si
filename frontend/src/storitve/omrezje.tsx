import { pridobiSupabase, pridobiSupabaseUporabnika } from "../supabase";
import type { PodatkiOmrezja, VrstaVozlisca } from "../podatki/omrezje";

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

interface PridruzenoPodjetje {
  popolno_ime: string | null;
}

interface PodjetnikVrstica {
  id: number;
  polno_ime: string;
  vloga: "ustanovitelj" | "zastopnik";
  funkcija: string | null;
  podjetja: PridruzenoPodjetje | PridruzenoPodjetje[] | null;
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

function prvaVelika(besedilo: string): string {
  return besedilo.charAt(0).toUpperCase() + besedilo.slice(1);
}

function opisPodjetnika(podjetnik: PodjetnikVrstica): string {
  const vloga =
    podjetnik.vloga === "ustanovitelj"
      ? "Ustanovitelj"
      : prvaVelika(podjetnik.funkcija ?? "zastopnik");
  const podjetje = Array.isArray(podjetnik.podjetja)
    ? podjetnik.podjetja[0]
    : podjetnik.podjetja;
  const imePodjetja = podjetje?.popolno_ime;

  return imePodjetja ? `${vloga} · ${imePodjetja}` : vloga;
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

export async function isciPodjetnike(niz: string): Promise<RezultatIskanja[]> {
  const iskalniNiz = pocistiNiz(niz);
  if (!iskalniNiz) return [];

  const { data, error } = await pridobiSupabase()
    .schema("gold")
    .from("podjetniki")
    .select("id, polno_ime, vloga, funkcija, podjetja(popolno_ime)")
    .eq("je_pravna_oseba", false)
    .ilike("polno_ime", `%${iskalniNiz}%`)
    .order("polno_ime")
    .limit(NAJVEC_REZULTATOV);

  if (error) throw error;

  return (data ?? []).map((podjetnik: PodjetnikVrstica) => ({
    id: `podjetnik-${podjetnik.id}`,
    ime: podjetnik.polno_ime,
    vrsta: "oseba",
    podrobnost: opisPodjetnika(podjetnik),
  }));
}

export async function isciOsebe(niz: string): Promise<RezultatIskanja[]> {
  const [politiki, podjetniki] = await Promise.all([
    isciPolitike(niz),
    isciPodjetnike(niz),
  ]);

  return [...politiki, ...podjetniki];
}

export async function shraniOmrezje(
  podatki: PodatkiOmrezja,
  id: string | null,
): Promise<string> {
  const tabela = pridobiSupabaseUporabnika().schema("gold").from("omrezja");

  const { data, error } = id
    ? await tabela.update(podatki).eq("id", id).select("id").single()
    : await tabela.insert(podatki).select("id").single();

  if (error) throw error;

  return data.id as string;
}
