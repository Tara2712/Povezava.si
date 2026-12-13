import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { Logger } from "pino";
import type { Konfiguracija } from "./konfiguracija.js";
import { ustvariPotiIskanja } from "./poti/iskanje.js";
import { ustvariPotiJaz } from "./poti/jaz.js";
import type { KontekstPoti } from "./poti/kontekst.js";
import { ustvariPotiOmrezij } from "./poti/omrezja.js";
import { ustvariPotiRegistra } from "./poti/register.js";
import { potiZdravja } from "./poti/zdravje.js";
import type { Register } from "./storitve/register.js";
import type { OdjemalecUporabnika } from "./storitve/supabase.js";
import { belezenjeZahtev } from "./vmesna/belezenje.js";
import { nenajdeno, obravnavaNapak } from "./vmesna/napake.js";
import { ustvariOmejitve } from "./vmesna/omejitevHitrosti.js";
import { ustvariPreveriZeton, type PreveriIdZeton } from "./vmesna/preveriZeton.js";

export interface Odvisnosti {
  dnevnik: Logger;
  preveriIdZeton: PreveriIdZeton;
  supabase: OdjemalecUporabnika;
  register: Register;
}

export function ustvariAplikacijo(konfiguracija: Konfiguracija, odvisnosti: Odvisnosti): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", konfiguracija.ZAUPAJ_PROXYJU);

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

  app.use("/api/zdravje", potiZdravja);

  const omejitve = ustvariOmejitve();
  app.use("/api", omejitve.splosna);

  app.use(express.json({ limit: "600kb" }));

  const kontekst: KontekstPoti = {
    zahtevajPrijavo: ustvariPreveriZeton(odvisnosti.preveriIdZeton),
    neobveznaPrijava: ustvariPreveriZeton(odvisnosti.preveriIdZeton, { obvezno: false }),
    omejitve,
    supabase: odvisnosti.supabase,
    register: odvisnosti.register,
    supabaseUrl: konfiguracija.SUPABASE_URL,
  };

  app.use("/api/jaz", ustvariPotiJaz(kontekst.zahtevajPrijavo));
  app.use("/api/omrezja", ustvariPotiOmrezij(kontekst));
  app.use("/api/iskanje", ustvariPotiIskanja(kontekst));
  app.use("/api/register", ustvariPotiRegistra(kontekst));

  app.use(nenajdeno);
  app.use(obravnavaNapak);

  return app;
}