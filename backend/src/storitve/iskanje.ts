import type { SupabaseClient } from "@supabase/supabase-js";
import type { Logger } from "pino";
import { napakaBaze } from "./napakeBaze.js";
import type { NajdenPodjetnik, Register } from "./register.js";

export interface RezultatIskanja {
  id: string;
  ime: string;
  vrsta: "oseba" | "podjetje";
  podrobnost: string;
  izvor?: "uporabnik";
}

export type VrstaIskanja = "osebe" | "podjetja";

export interface ViriIskanja {
  javni: SupabaseClient;
  uporabnik: SupabaseClient;
  register: Register;
}

const NAJVEC = 8;

const TIPI_OSEB: Record<string, string> = {
  podjetnik: "Podjetnik",
  akademik: "Akademik",
  politik: "Politik",
  drugo: "Drugo",
};

const prvaVelika = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function besede(niz: string): string[] {
  return niz.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 5);
}

async function podjetjaIzRegistra(javni: SupabaseClient, niz: string): Promise<RezultatIskanja[]> {
  const { data, error } = await javni.schema("gold").rpc("isci_podjetja", { niz, meja: NAJVEC });
  if (error) throw napakaBaze(error, "Iskanje podjetij");
  return (data ?? []).map((p: { maticna_stevilka: number; popolno_ime: string | null; naselje: string | null }) => ({
    id: `podjetje-${p.maticna_stevilka}`,
    ime: p.popolno_ime ?? `Podjetje ${p.maticna_stevilka}`,
    vrsta: "podjetje" as const,
    podrobnost: p.naselje ? `${p.naselje} · ${p.maticna_stevilka}` : String(p.maticna_stevilka),
  }));
}

async function politiki(javni: SupabaseClient, niz: string): Promise<RezultatIskanja[]> {
  const { data, error } = await javni.schema("gold").rpc("isci_politike", { niz, meja: NAJVEC });
  if (error) throw napakaBaze(error, "Iskanje politikov");
  return (data ?? []).map((p: { oseba_sifra: string; polno_ime: string; poslanska_skupina: string | null }) => ({
    id: `politik-${p.oseba_sifra}`,
    ime: p.polno_ime,
    vrsta: "oseba" as const,
    podrobnost: p.poslanska_skupina ?? "Politik",
  }));
}

function opisPodjetnika(p: NajdenPodjetnik): string {
  const vloga = p.vloga === "ustanovitelj" ? "Ustanovitelj" : prvaVelika(p.funkcija ?? "zastopnik");
  return p.podjetje ? `${vloga} · ${p.podjetje}` : vloga;
}

async function podjetniki(register: Register, niz: string): Promise<RezultatIskanja[]> {
  const najdeni = await register.isciPodjetnike(niz, NAJVEC);
  return najdeni.map((p) => ({
    id: `podjetnik-${p.id}`,
    ime: p.polno_ime,
    vrsta: "oseba" as const,
    podrobnost: opisPodjetnika(p),
  }));
}

async function lastneOsebe(uporabnik: SupabaseClient, niz: string): Promise<RezultatIskanja[]> {
  const iskane = besede(niz);
  if (iskane.length === 0) return [];

  let poizvedba = uporabnik
    .schema("gold")
    .from("uporabniske_osebe")
    .select("id, ime, priimek, tip, poklic, organizacija");
  for (const b of iskane) poizvedba = poizvedba.or(`ime.ilike.%${b}%,priimek.ilike.%${b}%`);

  const { data, error } = await poizvedba.order("priimek").limit(NAJVEC);
  if (error) throw napakaBaze(error, "Iskanje lastnih oseb");

  return (data ?? []).map(
    (o: { id: number; ime: string; priimek: string; tip: string; poklic: string | null; organizacija: string | null }) => ({
      id: `uporabnik-${o.id}`,
      ime: `${o.ime} ${o.priimek}`.trim(),
      vrsta: "oseba" as const,
      podrobnost: [TIPI_OSEB[o.tip] ?? prvaVelika(o.tip), o.poklic, o.organizacija].filter(Boolean).join(" · "),
      izvor: "uporabnik" as const,
    }),
  );
}

async function lastnaPodjetja(uporabnik: SupabaseClient, niz: string): Promise<RezultatIskanja[]> {
  const iskane = besede(niz);
  if (iskane.length === 0) return [];

  let poizvedba = uporabnik
    .schema("gold")
    .from("uporabniska_podjetja")
    .select("id, naziv, maticna_stevilka, kraj");
  for (const b of iskane) poizvedba = poizvedba.or(`naziv.ilike.%${b}%,maticna_stevilka.ilike.%${b}%`);

  const { data, error } = await poizvedba.order("naziv").limit(NAJVEC);
  if (error) throw napakaBaze(error, "Iskanje lastnih podjetij");

  return (data ?? []).map((p: { id: number; naziv: string; maticna_stevilka: string | null; kraj: string | null }) => ({
    id: `uporabnik-podjetje-${p.id}`,
    ime: p.naziv,
    vrsta: "podjetje" as const,
    podrobnost: [p.kraj, p.maticna_stevilka].filter(Boolean).join(" · ") || "Podjetje",
    izvor: "uporabnik" as const,
  }));
}

export async function isci(
  viri: ViriIskanja,
  niz: string,
  vrsta: VrstaIskanja,
  dnevnik: Logger,
): Promise<RezultatIskanja[]> {
  const iskanja =
    vrsta === "osebe"
      ? [lastneOsebe(viri.uporabnik, niz), politiki(viri.javni, niz), podjetniki(viri.register, niz)]
      : [lastnaPodjetja(viri.uporabnik, niz), podjetjaIzRegistra(viri.javni, niz)];

  const rezultati = await Promise.allSettled(iskanja);
  const uspesni = rezultati.filter((r) => r.status === "fulfilled");

  for (const r of rezultati) {
    if (r.status === "rejected") dnevnik.warn({ err: r.reason }, "Del iskanja ni uspel");
  }
  if (uspesni.length === 0) {
    throw (rezultati[0] as PromiseRejectedResult).reason;
  }

  return uspesni.flatMap((r) => r.value);
}