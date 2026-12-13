import { Router } from "express";
import { shemaIdOmrezja, shemaOmrezja } from "../sheme/omrezje.js";
import { posodobiOmrezje, preberiVozlisca, ustvariOmrezje } from "../storitve/omrezja.js";
import { podrobnostiRegistra, zahtevaIzVozlisc } from "../storitve/podrobnosti.js";
import { preveriSlike } from "../storitve/validacija.js";
import { uporabnik } from "../vmesna/preveriZeton.js";
import { razcleni } from "../vmesna/validacija.js";
import type { KontekstPoti } from "./kontekst.js";

export function ustvariPotiOmrezij(k: KontekstPoti): Router {
  const poti = Router();

  poti.post("/", k.zahtevajPrijavo, k.omejitve.shranjevanje, async (req, res) => {
    const { uid, zeton } = uporabnik(req);
    const omrezje = razcleni(shemaOmrezja, req.body);
    preveriSlike(omrezje, uid, k.supabaseUrl);

    const id = await ustvariOmrezje(k.supabase(zeton), omrezje);
    res.status(201).location(`/api/omrezja/${id}`).json({ id });
  });

  poti.put("/:id", k.zahtevajPrijavo, k.omejitve.shranjevanje, async (req, res) => {
    const { uid, zeton } = uporabnik(req);
    const { id } = razcleni(shemaIdOmrezja, req.params);
    const omrezje = razcleni(shemaOmrezja, req.body);
    preveriSlike(omrezje, uid, k.supabaseUrl);

    await posodobiOmrezje(k.supabase(zeton), id, omrezje);
    res.json({ id });
  });

  poti.get("/:id/podrobnosti", k.neobveznaPrijava, k.omejitve.iskanje, async (req, res) => {
    const { id } = razcleni(shemaIdOmrezja, req.params);
    const vozlisca = await preberiVozlisca(k.supabase(req.uporabnik?.zeton ?? null), id);
    res.json(await podrobnostiRegistra(k.register, zahtevaIzVozlisc(vozlisca)));
  });

  return poti;
}