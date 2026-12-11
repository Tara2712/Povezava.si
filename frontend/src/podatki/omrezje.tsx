export type VrstaVozlisca = "oseba" | "podjetje";
export type IzvorVozlisca = "baza" | "uporabnik";
export type BarvaElementa = "rdeca" | "rumena" | "zelena" | "modra";

export const BARVE_ELEMENTOV: { vrednost: BarvaElementa; oznaka: string }[] = [
  { vrednost: "rdeca", oznaka: "Rdeča" },
  { vrednost: "rumena", oznaka: "Rumena" },
  { vrednost: "zelena", oznaka: "Zelena" },
  { vrednost: "modra", oznaka: "Modra" },
];

export interface Vozlisce {
  id: string;
  ime: string;
  vrsta: VrstaVozlisca;
  izvor: IzvorVozlisca;
  x: number;
  y: number;
  slika?: string;
  barva?: BarvaElementa;
}

export interface PovezavaOmrezja {
  id: string;
  izVozliscaId: string;
  vVozlisceId: string;
  oznaka: string;
}

export interface OpombaOmrezja {
  id: string;
  vozlisceId: string;
  besedilo: string;
  x: number;
  y: number;
  barva?: BarvaElementa;
}

export interface PodatkiOmrezja {
  naslov: string;
  javno: boolean;
  zapiski: string;
  vozlisca: Vozlisce[];
  povezave: PovezavaOmrezja[];
  opombe: OpombaOmrezja[];
}

export const PRIVZETI_NASLOV_OMREZJA = "Novo omrežje";

export interface TipOsebe {
  vrednost: string;
  oznaka: string;
}

export const TIPI_OSEB: TipOsebe[] = [
  { vrednost: "podjetnik", oznaka: "Podjetnik" },
  { vrednost: "akademik", oznaka: "Akademik" },
  { vrednost: "politik", oznaka: "Politik" },
  { vrednost: "drugo", oznaka: "Drugo" },
];

export interface NovaOseba {
  ime: string;
  priimek: string;
  tip: string;
  poklic: string;
  organizacija: string;
  kraj: string;
  drzava: string;
  opis: string;
  virUrl: string;
}

export interface NovoPodjetje {
  naziv: string;
  maticnaStevilka: string;
  davcnaStevilka: string;
  dejavnost: string;
  naslov: string;
  posta: string;
  kraj: string;
  drzava: string;
  spletnaStran: string;
  email: string;
  telefon: string;
  opis: string;
  virUrl: string;
}
