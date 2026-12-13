import { Router, type RequestHandler } from "express";
import { uporabnik } from "../vmesna/preveriZeton.js";

export function ustvariPotiJaz(zahtevajPrijavo: RequestHandler): Router {
  const poti = Router();

  poti.get("/", zahtevajPrijavo, (req, res) => {
    const { uid, eposta, epostaPotrjena } = uporabnik(req);
    res.json({ uid, eposta, epostaPotrjena });
  });

  return poti;
}