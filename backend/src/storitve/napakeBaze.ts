import { NapakaApi } from "../vmesna/napake.js";

interface NapakaPostgrest {
  code?: string;
  message?: string;
}

export function napakaBaze(napaka: NapakaPostgrest, kaj: string): Error {
  switch (napaka.code) {
    case "23514": // kršitev CHECK
    case "22023": // RAISE ... USING ERRCODE = '22023'
      return new NapakaApi(400, "ZAVRNILA_BAZA", `${kaj}: baza je zavrnila podatke, ker kršijo omejitve.`);
    case "22P02": // napačna oblika
      return new NapakaApi(400, "NEVELJAVNI_PODATKI", `${kaj}: napačna oblika podatkov.`);
    case "42501": // RLS ali GRANT
      return new NapakaApi(403, "NI_DOVOLJENJA", "Za to dejanje nimate dovoljenja.");
    default:
      return new Error(`${kaj}: napaka baze`, { cause: napaka });
  }
}