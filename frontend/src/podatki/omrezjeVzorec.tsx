export type VrstaVozlisca = "oseba" | "podjetje";
export type IzvorVozlisca = "baza" | "uporabnik";

export interface Vozlisce {
  id: string;
  ime: string;
  vrsta: VrstaVozlisca;
  izvor: IzvorVozlisca;
  // Položaj na platnu v odstotkih (0–100)
  x: number;
  y: number;
}

export interface PovezavaOmrezja {
  id: string;
  izVozliscaId: string;
  vVozlisceId: string;
}

export interface OpombaOmrezja {
  id: string;
  vozlisceId: string;
  besedilo: string;
  x: number;
  y: number;
}

export const PRIVZETI_NASLOV_OMREZJA = "Novo omrežje";

// Začasni vzorčni podatki, da je izgled strani viden pred povezavo z bazo.
export const VZORCNA_VOZLISCA: Vozlisce[] = [
  { id: "v1", ime: "Podjetje d.o.o.", vrsta: "podjetje", izvor: "baza", x: 24, y: 26 },
  { id: "v2", ime: "Drugo podjetje", vrsta: "podjetje", izvor: "baza", x: 74, y: 26 },
  { id: "v3", ime: "Janez Novak", vrsta: "oseba", izvor: "baza", x: 50, y: 56 },
  { id: "v4", ime: "Marko Kovač", vrsta: "oseba", izvor: "uporabnik", x: 20, y: 76 },
];

export const VZORCNE_POVEZAVE: PovezavaOmrezja[] = [
  { id: "p1", izVozliscaId: "v1", vVozlisceId: "v2" },
  { id: "p2", izVozliscaId: "v1", vVozlisceId: "v3" },
  { id: "p3", izVozliscaId: "v3", vVozlisceId: "v2" },
  { id: "p4", izVozliscaId: "v1", vVozlisceId: "v4" },
];

export const VZORCNE_OPOMBE: OpombaOmrezja[] = [
  {
    id: "o1",
    vozlisceId: "v2",
    besedilo: "Opomba: tukaj bo besedilo opombe.",
    x: 80,
    y: 52,
  },
];
