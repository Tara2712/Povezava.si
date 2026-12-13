import type { ErrorRequestHandler, RequestHandler } from "express";

export class NapakaApi extends Error {
  readonly status: number;
  readonly koda: string;
  readonly podrobnosti?: unknown;

  constructor(status: number, koda: string, sporocilo: string, podrobnosti?: unknown) {
    super(sporocilo);
    this.name = "NapakaApi";
    this.status = status;
    this.koda = koda;
    this.podrobnosti = podrobnosti;
  }
}

function jeNapakaTelesa(napaka: unknown): napaka is { type: string; status: number } {
  return (
    typeof napaka === "object" &&
    napaka !== null &&
    "type" in napaka &&
    "status" in napaka &&
    typeof napaka.type === "string"
  );
}

export const nenajdeno: RequestHandler = (req, _res, next) => {
  next(new NapakaApi(404, "NI_NAJDENO", `Pot ${req.method} ${req.path} ne obstaja.`));
};

export const obravnavaNapak: ErrorRequestHandler = (napaka, req, res, next) => {
  if (res.headersSent) {
    next(napaka);
    return;
  }

  if (napaka instanceof NapakaApi) {
    res.status(napaka.status).json({
      napaka: { koda: napaka.koda, sporocilo: napaka.message, podrobnosti: napaka.podrobnosti },
    });
    return;
  }

  if (jeNapakaTelesa(napaka)) {
    if (napaka.type === "entity.too.large") {
      res.status(413).json({ napaka: { koda: "PREVELIKA_ZAHTEVA", sporocilo: "Podatki so preveliki." } });
      return;
    }
    if (napaka.type === "entity.parse.failed") {
      res.status(400).json({ napaka: { koda: "NEVELJAVEN_JSON", sporocilo: "Telo zahteve ni veljaven JSON." } });
      return;
    }
  }

  req.log.error({ err: napaka }, "Nepričakovana napaka");
  res.status(500).json({
    napaka: { koda: "NOTRANJA_NAPAKA", sporocilo: "Prišlo je do napake na strežniku." },
  });
};