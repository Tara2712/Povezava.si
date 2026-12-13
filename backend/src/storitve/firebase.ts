import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { PreveriIdZeton } from "../vmesna/preveriZeton.js";

export function ustvariFirebasePreverjanje(idProjekta: string): PreveriIdZeton {
  const aplikacija = initializeApp({ projectId: idProjekta }, "povezava-api");
  const avtentikacija = getAuth(aplikacija);
  return (zeton) => avtentikacija.verifyIdToken(zeton);
}