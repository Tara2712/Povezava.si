import type { Vozlisce } from "../sheme/omrezje.js";
import type { PodjetnikPoId, Register, Ustanovitelj, VlogaPoImenu } from "./register.js";

export interface ZahtevaPodrobnosti {
  maticne: number[];
  podjetniki: number[];
  imena: string[];
}

export interface PodrobnostiRegistra {
  ustanovitelji: Ustanovitelj[];
  podjetniki: PodjetnikPoId[];
  vloge: (VlogaPoImenu & { zanesljivost: "ime" })[];
}

export function zahtevaIzVozlisc(vozlisca: Pick<Vozlisce, "id" | "vrsta" | "ime">[]): ZahtevaPodrobnosti {
  const stevilka = (id: string, predpona: string) =>
    id.startsWith(predpona) && /^\d+$/.test(id.slice(predpona.length)) ? Number(id.slice(predpona.length)) : null;

  const maticne = new Set<number>();
  const podjetniki = new Set<number>();
  const imena = new Set<string>();

  for (const v of vozlisca) {
    const maticna = stevilka(v.id, "podjetje-");
    if (maticna !== null) maticne.add(maticna);
    const podjetnik = stevilka(v.id, "podjetnik-");
    if (podjetnik !== null) podjetniki.add(podjetnik);
    if (v.vrsta === "oseba" && v.ime.trim()) imena.add(v.ime);
  }

  return { maticne: [...maticne], podjetniki: [...podjetniki], imena: [...imena] };
}

export async function podrobnostiRegistra(
  register: Register,
  zahteva: ZahtevaPodrobnosti,
): Promise<PodrobnostiRegistra> {
  const [ustanovitelji, podjetniki, vloge] = await Promise.all([
    zahteva.maticne.length ? register.ustanoviteljiPodjetij(zahteva.maticne) : [],
    zahteva.podjetniki.length ? register.podjetnikiPoId(zahteva.podjetniki) : [],
    zahteva.imena.length ? register.vlogePoImenu(zahteva.imena) : [],
  ]);

  return {
    ustanovitelji,
    podjetniki,
    vloge: vloge.map((v) => ({ ...v, zanesljivost: "ime" as const })),
  };
}