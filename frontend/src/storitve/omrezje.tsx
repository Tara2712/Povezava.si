import { pridobiSupabase, pridobiSupabaseUporabnika } from "../supabase";
import { TIPI_OSEB } from "../podatki/omrezje";
import type {
  IzvorVozlisca,
  NovaOseba,
  NovoPodjetje,
  PodatkiOmrezja,
  VrstaVozlisca,
} from "../podatki/omrezje";

export interface RezultatIskanja {
  id: string;
  ime: string;
  vrsta: VrstaVozlisca;
  podrobnost: string;
  izvor?: IzvorVozlisca;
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

interface UporabniskaOsebaVrstica {
  id: number;
  ime: string;
  priimek: string;
  tip: string;
  poklic: string | null;
  organizacija: string | null;
}

interface UporabniskoPodjetjeVrstica {
  id: number;
  naziv: string;
  maticna_stevilka: string | null;
  kraj: string | null;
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
const STEVK_MATICNE = 10;

function pocistiNiz(niz: string): string {
  return niz.replace(/[%_\\,()"]/g, " ").trim();
}

async function isciPodjetjaIzBaze(niz: string): Promise<RezultatIskanja[]> {
  const iskalniNiz = pocistiNiz(niz);
  if (!iskalniNiz) return [];

  const poizvedba = pridobiSupabase()
    .schema("gold")
    .from("podjetja")
    .select("maticna_stevilka, popolno_ime, naselje");

  const stevke = iskalniNiz.replace(/\s/g, "");
  const jeMaticna = /^\d+$/.test(stevke);
  if (jeMaticna && stevke.length > STEVK_MATICNE) return [];

  const faktor = jeMaticna ? 10 ** (STEVK_MATICNE - stevke.length) : 1;
  const { data, error } = await (jeMaticna
    ? poizvedba
        .gte("maticna_stevilka", Number(stevke) * faktor)
        .lt("maticna_stevilka", (Number(stevke) + 1) * faktor)
        .order("maticna_stevilka")
    : poizvedba.ilike("popolno_ime", `%${iskalniNiz}%`).order("popolno_ime")
  ).limit(NAJVEC_REZULTATOV);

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

function oznakaTipaOsebe(tip: string): string {
  return TIPI_OSEB.find((t) => t.vrednost === tip)?.oznaka ?? prvaVelika(tip);
}

function izUporabniskeOsebe(oseba: UporabniskaOsebaVrstica): RezultatIskanja {
  const podrobnost = [oznakaTipaOsebe(oseba.tip), oseba.poklic, oseba.organizacija]
    .filter(Boolean)
    .join(" · ");

  return {
    id: `uporabnik-${oseba.id}`,
    ime: `${oseba.ime} ${oseba.priimek}`.trim(),
    vrsta: "oseba",
    podrobnost,
    izvor: "uporabnik",
  };
}

const STOLPCI_UPORABNISKE_OSEBE = "id, ime, priimek, tip, poklic, organizacija";

export async function isciUporabniskeOsebe(niz: string): Promise<RezultatIskanja[]> {
  const besede = pocistiNiz(niz).split(/\s+/).filter(Boolean);
  if (besede.length === 0) return [];

  let poizvedba = pridobiSupabaseUporabnika()
    .schema("gold")
    .from("uporabniske_osebe")
    .select(STOLPCI_UPORABNISKE_OSEBE);

  for (const beseda of besede) {
    poizvedba = poizvedba.or(`ime.ilike.%${beseda}%,priimek.ilike.%${beseda}%`);
  }

  const { data, error } = await poizvedba.order("priimek").limit(NAJVEC_REZULTATOV);

  if (error) throw error;

  return (data ?? []).map((oseba: UporabniskaOsebaVrstica) => izUporabniskeOsebe(oseba));
}

export async function isciOsebe(niz: string): Promise<RezultatIskanja[]> {
  const [politiki, podjetniki, uporabniske] = await Promise.allSettled([
    isciPolitike(niz),
    isciPodjetnike(niz),
    isciUporabniskeOsebe(niz),
  ]);

  if (
    politiki.status === "rejected" &&
    podjetniki.status === "rejected" &&
    uporabniske.status === "rejected"
  ) {
    throw politiki.reason;
  }

  const rezultati: RezultatIskanja[] = [];
  for (const iskanje of [uporabniske, politiki, podjetniki]) {
    if (iskanje.status === "fulfilled") rezultati.push(...iskanje.value);
    else console.error(iskanje.reason);
  }

  return rezultati;
}

const STOLPCI_UPORABNISKA_PODJETJA = "id, naziv, maticna_stevilka, kraj";

function izUporabniskegaPodjetja(podjetje: UporabniskoPodjetjeVrstica): RezultatIskanja {
  const podrobnost = [podjetje.kraj, podjetje.maticna_stevilka].filter(Boolean).join(" · ");

  return {
    id: `uporabnik-podjetje-${podjetje.id}`,
    ime: podjetje.naziv,
    vrsta: "podjetje",
    podrobnost: podrobnost || "Podjetje",
    izvor: "uporabnik",
  };
}

async function isciUporabniskaPodjetja(niz: string): Promise<RezultatIskanja[]> {
  const besede = pocistiNiz(niz).split(/\s+/).filter(Boolean);
  if (besede.length === 0) return [];

  let poizvedba = pridobiSupabaseUporabnika()
    .schema("gold")
    .from("uporabniska_podjetja")
    .select(STOLPCI_UPORABNISKA_PODJETJA);

  for (const beseda of besede) {
    poizvedba = poizvedba.or(`naziv.ilike.%${beseda}%,maticna_stevilka.ilike.%${beseda}%`);
  }

  const { data, error } = await poizvedba.order("naziv").limit(NAJVEC_REZULTATOV);

  if (error) throw error;

  return (data ?? []).map((podjetje: UporabniskoPodjetjeVrstica) =>
    izUporabniskegaPodjetja(podjetje),
  );
}

export async function isciPodjetja(niz: string): Promise<RezultatIskanja[]> {
  const [izBaze, uporabniska] = await Promise.allSettled([
    isciPodjetjaIzBaze(niz),
    isciUporabniskaPodjetja(niz),
  ]);

  if (izBaze.status === "rejected" && uporabniska.status === "rejected") {
    throw izBaze.reason;
  }

  const rezultati: RezultatIskanja[] = [];
  for (const iskanje of [uporabniska, izBaze]) {
    if (iskanje.status === "fulfilled") rezultati.push(...iskanje.value);
    else console.error(iskanje.reason);
  }

  return rezultati;
}

function neprazno(vrednost: string): string | null {
  const ociscena = vrednost.trim();
  return ociscena === "" ? null : ociscena;
}

export async function dodajOsebo(oseba: NovaOseba): Promise<RezultatIskanja> {
  const { data, error } = await pridobiSupabaseUporabnika()
    .schema("gold")
    .from("uporabniske_osebe")
    .insert({
      ime: oseba.ime.trim(),
      priimek: oseba.priimek.trim(),
      tip: oseba.tip,
      poklic: neprazno(oseba.poklic),
      organizacija: neprazno(oseba.organizacija),
      kraj: neprazno(oseba.kraj),
      drzava: neprazno(oseba.drzava),
      opis: neprazno(oseba.opis),
      vir_url: neprazno(oseba.virUrl),
    })
    .select(STOLPCI_UPORABNISKE_OSEBE)
    .single();

  if (error) throw error;

  return izUporabniskeOsebe(data as UporabniskaOsebaVrstica);
}

export async function dodajPodjetje(podjetje: NovoPodjetje): Promise<RezultatIskanja> {
  const { data, error } = await pridobiSupabaseUporabnika()
    .schema("gold")
    .from("uporabniska_podjetja")
    .insert({
      naziv: podjetje.naziv.trim(),
      maticna_stevilka: neprazno(podjetje.maticnaStevilka),
      davcna_stevilka: neprazno(podjetje.davcnaStevilka),
      dejavnost: neprazno(podjetje.dejavnost),
      naslov: neprazno(podjetje.naslov),
      posta: neprazno(podjetje.posta),
      kraj: neprazno(podjetje.kraj),
      drzava: neprazno(podjetje.drzava),
      spletna_stran: neprazno(podjetje.spletnaStran),
      email: neprazno(podjetje.email),
      telefon: neprazno(podjetje.telefon),
      opis: neprazno(podjetje.opis),
      vir_url: neprazno(podjetje.virUrl),
    })
    .select(STOLPCI_UPORABNISKA_PODJETJA)
    .single();

  if (error) throw error;

  return izUporabniskegaPodjetja(data as UporabniskoPodjetjeVrstica);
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
