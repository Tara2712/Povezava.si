import type { PrijavljenUporabnik } from "../vmesna/preveriZeton.js";

declare global {
  namespace Express {
    interface Request {
      uporabnik?: PrijavljenUporabnik;
    }
  }
}

export {};