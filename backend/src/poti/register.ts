import { Router } from "express";
import { shemaPodrobnosti } from "../sheme/iskanje.js";
import { podrobnostiRegistra } from "../storitve/podrobnosti.js";
import { razcleni } from "../vmesna/validacija.js";
import type { KontekstPoti } from "./kontekst.js";

export function ustvariPotiRegistra(k: KontekstPoti): Router {
  const poti = Router();

  poti.post("/podrobnosti", k.zahtevajPrijavo, k.omejitve.iskanje, async (req, res) => {
    const zahteva = razcleni(shemaPodrobnosti, req.body);
    res.json(await podrobnostiRegistra(k.register, zahteva));
  });

  return poti;
}
