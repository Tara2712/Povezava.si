import { useEffect, useState } from "react";
import { pridobiSupabaseUporabnika } from "../supabase";
import { jePrijavljen, klicApi } from "./api";
import { TIPI_OSEB } from "../podatki/omrezje";
import type { Vozlisce } from "../podatki/omrezje";

export interface PodrobnostiVozlisca {
  vrstice: string[];
  namig: string;
}

export type PodrobnostiPoId = Record<string, PodrobnostiVozlisca>;

interface PodjetjeVrstica {
  maticna_stevilka: number;
  naselje: string | null;
}

interface UstanoviteljVrstica {
  maticna_stevilka: number;
  polno_ime: string;
}

interface UporabniskoPodjetjeVrstica {
  id: number;
  kraj: string | null;
  maticna_stevilka: string | null;
}

interface PolitikVrstica {
  oseba_sifra: string;
  je_poslanec: boolean | null;
  poslanska_skupina: string | null;
}

interface PodjetnikVrstica {
  id: number;
  vloga: "ustanovitelj" | "zastopnik";
  funkcija: string | null;
  podjetje: string | null;
}

interface UporabniskaOsebaVrstica {
  id: number;
  tip: string;
  poklic: string | null;
  organizacija: string | null;
}

interface VlogaPoImenu {
  ime: string;
  vir: "politik" | "podjetnik";
  opis: string;
  zanesljivost: "ime";
}

interface PodrobnostiRegistra {
  ustanovitelji: UstanoviteljVrstica[];
  podjetniki: PodjetnikVrstica[];
  vloge: VlogaPoImenu[];
}

const PRAZEN_REGISTER: PodrobnostiRegistra = { ustanovitelji: [], podjetniki: [], vloge: [] };
const NAJVEC_IMEN_NA_KLIC = 100;

type Izvor =
  | { vrsta: "podjetje"; maticna: number }
  | { vrsta: "uporabnisko-podjetje"; id: number }
  | { vrsta: "politik"; sifra: string }
  | { vrsta: "podjetnik"; id: number }
  | { vrsta: "uporabniska-oseba"; id: number };

function razberiIzvor(id: string): Izvor | null {
  const ujemanje = (predpona: string) =>
    id.startsWith(predpona) ? id.slice(predpona.length) : null;

  const uporabniskoPodjetje = ujemanje("uporabnik-podjetje-");
  if (uporabniskoPodjetje) return { vrsta: "uporabnisko-podjetje", id: Number(uporabniskoPodjetje) };

  const podjetje = ujemanje("podjetje-");
  if (podjetje) return { vrsta: "podjetje", maticna: Number(podjetje) };

  const politik = ujemanje("politik-");
  if (politik) return { vrsta: "politik", sifra: politik };

  const podjetnik = ujemanje("podjetnik-");
  if (podjetnik) return { vrsta: "podjetnik", id: Number(podjetnik) };

  const oseba = ujemanje("uporabnik-");
  if (oseba) return { vrsta: "uporabniska-oseba", id: Number(oseba) };

  return null;
}

function prvaVelika(besedilo: string): string {
  return besedilo.charAt(0).toUpperCase() + besedilo.slice(1);
}

function opisPolitika(politik: PolitikVrstica): string {
  const vloga = politik.je_poslanec ? "Poslanec" : "Politik";
  return politik.poslanska_skupina ? `${vloga} · ${politik.poslanska_skupina}` : vloga;
}

function opisPodjetnika(podjetnik: PodjetnikVrstica): string {
  const vloga =
    podjetnik.vloga === "ustanovitelj"
      ? "Ustanovitelj"
      : prvaVelika(podjetnik.funkcija ?? "zastopnik");
  return podjetnik.podjetje ? `${vloga} · ${podjetnik.podjetje}` : vloga;
}

function opisUporabniskeOsebe(oseba: UporabniskaOsebaVrstica): string {
  const tip = TIPI_OSEB.find((t) => t.vrednost === oseba.tip)?.oznaka ?? prvaVelika(oseba.tip);
  return [tip, oseba.poklic, oseba.organizacija].filter(Boolean).join(" · ");
}

/** "Prvi +2" za kartico; celoten seznam gre v namig. */
function skrajsanSeznam(predpona: string, elementi: string[]): string {
  const ostali = elementi.length - 1;
  return `${predpona}${elementi[0]}${ostali > 0 ? ` +${ostali}` : ""}`;
}

async function izvedi<T>(poizvedba: PromiseLike<{ data: T[] | null; error: unknown }>) {
  const { data, error } = await poizvedba;
  if (error) throw error;
  return data ?? [];
}

async function podrobnostiIzRegistra(
  maticne: number[],
  podjetniki: number[],
  imena: string[],
  omrezjeId?: string,
): Promise<PodrobnostiRegistra> {
  if (!maticne.length && !podjetniki.length && !imena.length) return PRAZEN_REGISTER;

  if (await jePrijavljen()) {
    const skupine: string[][] = [];
    for (let i = 0; i < imena.length; i += NAJVEC_IMEN_NA_KLIC) {
      skupine.push(imena.slice(i, i + NAJVEC_IMEN_NA_KLIC));
    }
    if (skupine.length === 0) skupine.push([]);

    const odgovori = await Promise.all(
      skupine.map((del, i) =>
        klicApi<PodrobnostiRegistra>("/api/register/podrobnosti", {
          metoda: "POST",
          telo: {
            maticne: i === 0 ? maticne : [],
            podjetniki: i === 0 ? podjetniki : [],
            imena: del,
          },
        }),
      ),
    );

    return {
      ustanovitelji: odgovori.flatMap((o) => o.ustanovitelji),
      podjetniki: odgovori.flatMap((o) => o.podjetniki),
      vloge: odgovori.flatMap((o) => o.vloge),
    };
  }

  if (omrezjeId) {
    return klicApi<PodrobnostiRegistra>(
      `/api/omrezja/${encodeURIComponent(omrezjeId)}/podrobnosti`,
      { prijava: "ce-je" },
    );
  }

  return PRAZEN_REGISTER;
}

const jeVeljavenId = (stevilo: number) => Number.isSafeInteger(stevilo) && stevilo > 0;

export async function pridobiPodrobnostiVozlisc(
  vozlisca: Vozlisce[],
  omrezjeId?: string,
): Promise<PodrobnostiPoId> {
  const gold = pridobiSupabaseUporabnika().schema("gold");
  const izvori = new Map(vozlisca.map((v) => [v.id, razberiIzvor(v.id)]));
  const zbiri = <T>(vrsta: Izvor["vrsta"], vrednost: (izvor: Izvor) => T) =>
    [...izvori.values()].filter((i): i is Izvor => i?.vrsta === vrsta).map(vrednost);

  const maticne = zbiri("podjetje", (i) => (i.vrsta === "podjetje" ? i.maticna : 0));
  const uporabniskaPodjetja = zbiri("uporabnisko-podjetje", (i) =>
    i.vrsta === "uporabnisko-podjetje" ? i.id : 0,
  );
  const politiki = zbiri("politik", (i) => (i.vrsta === "politik" ? i.sifra : ""));
  const podjetniki = zbiri("podjetnik", (i) => (i.vrsta === "podjetnik" ? i.id : 0));
  const uporabniskeOsebe = zbiri("uporabniska-oseba", (i) =>
    i.vrsta === "uporabniska-oseba" ? i.id : 0,
  );
  const imenaOseb = [...new Set(vozlisca.filter((v) => v.vrsta === "oseba").map((v) => v.ime))];
  const imenaZaRegister = imenaOseb.filter((ime) => ime.trim().length > 0 && ime.length <= 300);

  const prazno = Promise.resolve([]);
  const rezultati = await Promise.allSettled([
    maticne.length
      ? izvedi<PodjetjeVrstica>(
          gold.from("podjetja").select("maticna_stevilka, naselje").in("maticna_stevilka", maticne),
        )
      : prazno,
    uporabniskaPodjetja.length
      ? izvedi<UporabniskoPodjetjeVrstica>(
          gold
            .from("uporabniska_podjetja")
            .select("id, kraj, maticna_stevilka")
            .in("id", uporabniskaPodjetja),
        )
      : prazno,
    politiki.length
      ? izvedi<PolitikVrstica>(
          gold
            .from("politiki")
            .select("oseba_sifra, je_poslanec, poslanska_skupina")
            .in("oseba_sifra", politiki),
        )
      : prazno,
    uporabniskeOsebe.length
      ? izvedi<UporabniskaOsebaVrstica>(
          gold
            .from("uporabniske_osebe")
            .select("id, tip, poklic, organizacija")
            .in("id", uporabniskeOsebe),
        )
      : prazno,
  ]);

  let register = PRAZEN_REGISTER;
  try {
    register = await podrobnostiIzRegistra(
      [...new Set(maticne.filter(jeVeljavenId))],
      [...new Set(podjetniki.filter(jeVeljavenId))],
      imenaZaRegister,
      omrezjeId,
    );
  } catch (napaka) {
    console.error(napaka);
  }

  const podatki = rezultati.map((r) => {
    if (r.status === "rejected") console.error(r.reason);
    return r.status === "fulfilled" ? r.value : [];
  });
  const [podjetja, upPodjetja, politikiV, upOsebe] = podatki as [
    PodjetjeVrstica[],
    UporabniskoPodjetjeVrstica[],
    PolitikVrstica[],
    UporabniskaOsebaVrstica[],
  ];
  const { ustanovitelji, podjetniki: podjetnikiV, vloge: vlogePoImenu } = register;

  const rezultat: PodrobnostiPoId = {};

  for (const vozlisce of vozlisca) {
    const izvor = izvori.get(vozlisce.id);
    const vrstice: string[] = [];
    const namig: string[] = [];
    let lastnaVloga: string | null = null;

    if (izvor?.vrsta === "podjetje") {
      const podjetje = podjetja.find((p) => p.maticna_stevilka === izvor.maticna);
      vrstice.push([podjetje?.naselje, `Mat. ${izvor.maticna}`].filter(Boolean).join(" · "));
      const imena = ustanovitelji
        .filter((u) => u.maticna_stevilka === izvor.maticna)
        .map((u) => u.polno_ime);
      if (imena.length) {
        vrstice.push(skrajsanSeznam("Ustanovitelj: ", imena));
        namig.push(`Ustanovitelji: ${imena.join(", ")}`);
      }
      namig.unshift(vrstice[0]);
    } else if (izvor?.vrsta === "uporabnisko-podjetje") {
      const podjetje = upPodjetja.find((p) => p.id === izvor.id);
      const vrstica = [podjetje?.kraj, podjetje?.maticna_stevilka && `Mat. ${podjetje.maticna_stevilka}`]
        .filter(Boolean)
        .join(" · ");
      if (vrstica) {
        vrstice.push(vrstica);
        namig.push(vrstica);
      }
    } else if (izvor?.vrsta === "politik") {
      const politik = politikiV.find((p) => p.oseba_sifra === izvor.sifra);
      lastnaVloga = politik ? opisPolitika(politik) : "Politik";
    } else if (izvor?.vrsta === "podjetnik") {
      const podjetnik = podjetnikiV.find((p) => p.id === izvor.id);
      if (podjetnik) lastnaVloga = opisPodjetnika(podjetnik);
    } else if (izvor?.vrsta === "uporabniska-oseba") {
      const oseba = upOsebe.find((o) => o.id === izvor.id);
      if (oseba) lastnaVloga = opisUporabniskeOsebe(oseba) || null;
    }

    if (lastnaVloga) {
      vrstice.push(lastnaVloga);
      namig.push(lastnaVloga);
    }

    if (vozlisce.vrsta === "oseba") {
      const mozne = vlogePoImenu
        .filter((v) => v.ime === vozlisce.ime && v.opis !== lastnaVloga)
        .map((v) => v.opis);
      if (mozne.length) {
        vrstice.push(skrajsanSeznam("Možno: ", mozne));
        namig.push(`Možne vloge (ujemanje po imenu): ${mozne.join("; ")}`);
      }
    }

    rezultat[vozlisce.id] = { vrstice, namig: [vozlisce.ime, ...namig].join("\n") };
  }

  return rezultat;
}

export function usePodrobnostiVozlisc(vozlisca: Vozlisce[], omrezjeId?: string): PodrobnostiPoId {
  const [podrobnosti, setPodrobnosti] = useState<PodrobnostiPoId>({});
  const kljuc = vozlisca
    .map((v) => `${v.id}|${v.vrsta}|${v.ime}`)
    .sort((a, b) => a.localeCompare(b))
    .join("\n");

  useEffect(() => {
    if (!kljuc) return;
    let preklicano = false;

    const seznam = kljuc.split("\n").map((vrstica) => {
      const [id, vrsta, ...ime] = vrstica.split("|");
      return { id, vrsta, ime: ime.join("|"), izvor: "baza", x: 0, y: 0 } as Vozlisce;
    });

    pridobiPodrobnostiVozlisc(seznam, omrezjeId)
      .then((rezultat) => {
        if (!preklicano) setPodrobnosti(rezultat);
      })
      .catch(console.error);

    return () => {
      preklicano = true;
    };
  }, [kljuc, omrezjeId]);

  return podrobnosti;
}
