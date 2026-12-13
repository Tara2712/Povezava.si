import { Router } from "express";
import { shemaIskanja } from "../sheme/iskanje.js";
import { isci } from "../storitve/iskanje.js";
import { uporabnik } from "../vmesna/preveriZeton.js";
import { razcleni } from "../vmesna/validacija.js";
import type { KontekstPoti } from "./kontekst.js";

export function ustvariPotiIskanja(k: KontekstPoti): Router {
  const poti = Router();

  poti.get("/", k.zahtevajPrijavo, k.omejitve.iskanje, async (req, res) => {
    const { zeton } = uporabnik(req);
    const { q, vrsta } = razcleni(shemaIskanja, req.query);

    const rezultati = await isci(
      { javni: k.supabase(null), uporabnik: k.supabase(zeton), register: k.register },
      q,
      vrsta,
      req.log,
    );
    res.json({ rezultati });
  });

  return poti;
}