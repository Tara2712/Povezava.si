import { pridobiSupabaseUporabnika } from "../supabase";
import { klicApi } from "./api";
import { pocistiNeuporabljeneSlike } from "./slikeOseb";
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

const NAJMANJ_ZNAKOV = 2;
const NAJVEC_ZNAKOV = 100;

async function isci(niz: string, vrsta: "osebe" | "podjetja"): Promise<RezultatIskanja[]> {
  const q = niz.trim().slice(0, NAJVEC_ZNAKOV);
  if (q.length < NAJMANJ_ZNAKOV) return [];

  const { rezultati } = await klicApi<{ rezultati: RezultatIskanja[] }>(
    `/api/iskanje?${new URLSearchParams({ q, vrsta })}`,
  );
  return rezultati;
}

export function isciOsebe(niz: string): Promise<RezultatIskanja[]> {
  return isci(niz, "osebe");
}

export function isciPodjetja(niz: string): Promise<RezultatIskanja[]> {
  return isci(niz, "podjetja");
}

function prvaVelika(besedilo: string): string {
  return besedilo.charAt(0).toUpperCase() + besedilo.slice(1);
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
  const odgovor = id
    ? await klicApi<{ id: string }>(`/api/omrezja/${encodeURIComponent(id)}`, {
        metoda: "PUT",
        telo: podatki,
      })
    : await klicApi<{ id: string }>("/api/omrezja", { metoda: "POST", telo: podatki });

  pocistiNeuporabljeneSlike().catch(console.error);

  return odgovor.id;
}
