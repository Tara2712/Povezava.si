export type VrstaVozlisca = "oseba" | "podjetje";
export type IzvorVozlisca = "baza" | "uporabnik";

export interface Vozlisce {
  id: string;
  ime: string;
  vrsta: VrstaVozlisca;
  izvor: IzvorVozlisca;
  x: number;
  y: number;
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
