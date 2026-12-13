import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { NapakaApi } from "./napake.js";

function kljuc(req: Request): string {
  if (req.uporabnik) return `u:${req.uporabnik.uid}`;
  return `ip:${ipKeyGenerator(req.ip ?? "neznan")}`;
}

function omejitev(najvec: number, oknoMs: number, sporocilo: string) {
  return rateLimit({
    windowMs: oknoMs,
    limit: najvec,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: kljuc,
    handler: (_req, _res, next) => next(new NapakaApi(429, "PREVEC_ZAHTEV", sporocilo)),
  });
}

export function ustvariOmejitve() {
  return {
    splosna: omejitev(300, 60_000, "Preveč zahtev. Poskusite znova čez minuto."),
    iskanje: omejitev(60, 60_000, "Preveč iskanj. Poskusite znova čez minuto."),
    shranjevanje: omejitev(20, 60_000, "Preveč shranjevanj. Poskusite znova čez minuto."),
    prijave: omejitev(5, 60 * 60_000, "Preveč prijav vsebine. Poskusite znova čez eno uro."),
  };
}

export type Omejitve = ReturnType<typeof ustvariOmejitve>;