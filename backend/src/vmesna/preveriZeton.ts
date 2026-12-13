import type { Request, RequestHandler } from "express";
import { NapakaApi } from "./napake.js";

export interface PrijavljenUporabnik {
  uid: string;
  eposta: string | null;
  epostaPotrjena: boolean;
  zeton: string;
}

export type PreveriIdZeton = (
  zeton: string,
) => Promise<{ uid: string; email?: string; email_verified?: boolean }>;

export function ustvariPreveriZeton(
  preveriIdZeton: PreveriIdZeton,
  { obvezno = true }: { obvezno?: boolean } = {},
): RequestHandler {
  return async (req, _res, next) => {
    const zeton = req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!zeton) {
      if (!obvezno) {
        next();
        return;
      }
      throw new NapakaApi(401, "MANJKA_ZETON", "Za to dejanje se prijavite.");
    }

    let podatki;
    try {
      podatki = await preveriIdZeton(zeton);
    } catch {
      throw new NapakaApi(401, "NEVELJAVEN_ZETON", "Seja je potekla ali ni veljavna. Prijavite se znova.");
    }

    req.uporabnik = {
      uid: podatki.uid,
      eposta: podatki.email ?? null,
      epostaPotrjena: podatki.email_verified === true,
      zeton,
    };
    next();
  };
}

export function uporabnik(req: Request): PrijavljenUporabnik {
  if (!req.uporabnik) {
    throw new NapakaApi(401, "MANJKA_ZETON", "Za to dejanje se prijavite.");
  }
  return req.uporabnik;
}