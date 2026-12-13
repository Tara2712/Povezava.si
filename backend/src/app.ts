import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { Logger } from "pino";
import type { Konfiguracija } from "./konfiguracija.js";
import { potiZdravja } from "./poti/zdravje.js";
import { belezenjeZahtev } from "./vmesna/belezenje.js";
import { nenajdeno, obravnavaNapak } from "./vmesna/napake.js";

export interface Odvisnosti {
  dnevnik: Logger;
}

export function ustvariAplikacijo(konfiguracija: Konfiguracija, odvisnosti: Odvisnosti): Express {
  const app = express();

  app.disable("x-powered-by");

  app.use(belezenjeZahtev(odvisnosti.dnevnik));
  app.use(helmet());
  app.use(
    cors({
      origin: konfiguracija.CORS_IZVORI,
      methods: ["GET", "POST", "PUT", "DELETE"],
      allowedHeaders: ["Authorization", "Content-Type"],
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: "600kb" }));

  app.use("/api/zdravje", potiZdravja);

  app.use(nenajdeno);
  app.use(obravnavaNapak);

  return app;
}