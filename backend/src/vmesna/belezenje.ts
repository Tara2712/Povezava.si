import { pino, type Logger } from "pino";
import { pinoHttp } from "pino-http";
import type { Konfiguracija } from "../konfiguracija.js";

export function ustvariDnevnik(konfiguracija: Konfiguracija): Logger {
  return pino({
    level: konfiguracija.NODE_ENV === "test" ? "silent" : "info",
    transport:
      konfiguracija.NODE_ENV === "development"
        ? { target: "pino-pretty", options: { translateTime: "HH:MM:ss", ignore: "pid,hostname" } }
        : undefined,
  });
}

export function belezenjeZahtev(dnevnik: Logger) {
  return pinoHttp({
    logger: dnevnik,
    serializers: {
      req: (req: { id: unknown; method: string; url: string }) => ({
        id: req.id,
        metoda: req.method,
        pot: req.url.split("?")[0],
      }),
      res: (res: { statusCode: number }) => ({ status: res.statusCode }),
    },
  });
}