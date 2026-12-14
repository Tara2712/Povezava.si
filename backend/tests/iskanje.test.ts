import request from "supertest";
import { describe, expect, it } from "vitest";
import type { Register } from "../src/storitve/register.js";
import { lazniSupabase, prazenRegister, ustvariTestnoAplikacijo, VELJAVEN_ZETON } from "./pomocniki.js";

const prijava = { Authorization: `Bearer ${VELJAVEN_ZETON}` };

function baza() {
  return lazniSupabase((zeton, klici) => {
    const vse = klici.join(" ");
    if (zeton === null && vse.includes("rpc(isci_politike")) {
      return { data: [{ oseba_sifra: "P1", polno_ime: "Janez Poslanec", poslanska_skupina: null }], error: null };
    }
    if (zeton === null && vse.includes("rpc(isci_podjetja")) {
      return { data: [{ maticna_stevilka: 1234567, popolno_ime: "Podjetje d.o.o.", naselje: "Maribor" }], error: null };
    }
    if (zeton === VELJAVEN_ZETON && vse.includes("from(uporabniske_osebe)")) {
      return {
        data: [{ id: 7, ime: "Ana", priimek: "Novak", tip: "podjetnik", poklic: null, organizacija: "FERI" }],
        error: null,
      };
    }
    if (zeton === VELJAVEN_ZETON && vse.includes("from(uporabniska_podjetja)")) {
      return { data: [{ id: 3, naziv: "Moje podjetje", maticna_stevilka: null, kraj: null }], error: null };
    }
    return { data: [], error: null };
  });
}

const register: Register = {
  ...prazenRegister,
  isciPodjetnike: async () => [
    { id: 42, polno_ime: "Marko Direktor", vloga: "zastopnik", funkcija: "direktor", podjetje: "Firma d.o.o." },
  ],
  ustanoviteljiPodjetij: async (maticne) => maticne.map((m) => ({ maticna_stevilka: m, polno_ime: "Ustanovitelj" })),
  vlogePoImenu: async (imena) => imena.map((ime) => ({ ime, vir: "politik" as const, opis: "Poslanec" })),
};

describe("GET /api/iskanje", () => {
  it("osebe združi lastne osebe, politike in podjetnike", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza().odjemalec, register }))
      .get("/api/iskanje")
      .query({ q: "an", vrsta: "osebe" })
      .set(prijava);

    expect(odgovor.status).toBe(200);
    expect(odgovor.body.rezultati).toEqual([
      { id: "uporabnik-7", ime: "Ana Novak", vrsta: "oseba", podrobnost: "Podjetnik · FERI", izvor: "uporabnik" },
      { id: "politik-P1", ime: "Janez Poslanec", vrsta: "oseba", podrobnost: "Politik" },
      { id: "podjetnik-42", ime: "Marko Direktor", vrsta: "oseba", podrobnost: "Direktor · Firma d.o.o." },
    ]);
  });

  it("podjetja združi lastna podjetja in register", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza().odjemalec, register }))
      .get("/api/iskanje")
      .query({ q: "podjetje", vrsta: "podjetja" })
      .set(prijava);

    expect(odgovor.status).toBe(200);
    expect(odgovor.body.rezultati).toEqual([
      { id: "uporabnik-podjetje-3", ime: "Moje podjetje", vrsta: "podjetje", podrobnost: "Podjetje", izvor: "uporabnik" },
      { id: "podjetje-1234567", ime: "Podjetje d.o.o.", vrsta: "podjetje", podrobnost: "Maribor · 1234567" },
    ]);
  });

  it("zahteva prijavo", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).get("/api/iskanje").query({ q: "ana", vrsta: "osebe" });
    expect(odgovor.status).toBe(401);
  });
});

describe("POST /api/register/podrobnosti", () => {
  it("zavrne negativne matične številke", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo({ register }))
      .post("/api/register/podrobnosti")
      .set(prijava)
      .send({ maticne: [-1] });
    expect(odgovor.status).toBe(400);
  });
});

describe("GET /api/omrezja/:id/podrobnosti", () => {
  const ID = "3f1c2a7e-8b4d-4c1e-9f2a-1b2c3d4e5f60";

  it("javno omrežje prebere brez prijave in iz vozlišč sestavi zahtevo", async () => {
    const vozlisca = [
      { id: "podjetje-1234567", ime: "Podjetje", vrsta: "podjetje" },
      { id: "podjetnik-42", ime: "Marko", vrsta: "oseba" },
      { id: "politik-P1", ime: "Janez Poslanec", vrsta: "oseba" },
      { id: "podjetje-abc", ime: "Ročno", vrsta: "podjetje" },
    ];
    const javna = lazniSupabase({ data: { vozlisca }, error: null });
    let zahtevanePodjetnike: number[] = [];
    const odgovor = await request(
      ustvariTestnoAplikacijo({
        supabase: javna.odjemalec,
        register: {
          ...register,
          podjetnikiPoId: async (ids) => {
            zahtevanePodjetnike = ids;
            return [];
          },
        },
      }),
    ).get(`/api/omrezja/${ID}/podrobnosti`);

    expect(odgovor.status).toBe(200);
    expect(javna.zetoni).toEqual([null]);
    expect(zahtevanePodjetnike).toEqual([42]);
    expect(odgovor.body.ustanovitelji).toEqual([{ maticna_stevilka: 1234567, polno_ime: "Ustanovitelj" }]);
    expect(odgovor.body.vloge.map((v: { ime: string }) => v.ime)).toEqual(["Marko", "Janez Poslanec"]);
  });

  it("zasebno ali neobstoječe omrežje vrne 404", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: lazniSupabase({ data: null, error: null }).odjemalec }))
      .get(`/api/omrezja/${ID}/podrobnosti`);
    expect(odgovor.status).toBe(404);
  });
});
