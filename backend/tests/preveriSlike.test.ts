import { describe, expect, it } from "vitest";
import { shemaOmrezja } from "../src/sheme/omrezje.js";
import { preveriSlike } from "../src/storitve/validacija.js";
import { NapakaApi } from "../src/vmesna/napake.js";
import { SUPABASE_URL, UID, veljavnoOmrezje } from "./pomocniki.js";

const mapa = `${SUPABASE_URL}/storage/v1/object/public/slike-oseb/${UID}/`;

function omrezjeSSliko(slika: string | null) {
  return shemaOmrezja.parse(
    veljavnoOmrezje({
      vozlisca: [{ id: "a", ime: "Ana", vrsta: "oseba", izvor: "uporabnik", x: 0, y: 0, slika }],
    }),
  );
}

describe("preveriSlike", () => {
  it("dovoli vozlišče brez slike", () => {
    expect(() => preveriSlike(omrezjeSSliko(null), UID, SUPABASE_URL)).not.toThrow();
  });

  it("dovoli sliko iz lastne mape", () => {
    expect(() => preveriSlike(omrezjeSSliko(`${mapa}slika.webp`), UID, SUPABASE_URL)).not.toThrow();
  });

  it.each([
    ["tuja domena", "https://zlonamerno.si/slika.png"],
    ["mapa drugega uporabnika", `${SUPABASE_URL}/storage/v1/object/public/slike-oseb/drug/slika.png`],
    ["podmapa", `${mapa}podmapa/slika.png`],
    ["poizvedba", `${mapa}slika.png?x=1`],
    ["prazno ime", mapa],
  ])("zavrne sliko: %s", (_opis, slika) => {
    try {
      preveriSlike(omrezjeSSliko(slika), UID, SUPABASE_URL);
      expect.unreachable();
    } catch (napaka) {
      expect(napaka).toBeInstanceOf(NapakaApi);
      expect((napaka as NapakaApi).koda).toBe("NEDOVOLJENA_SLIKA");
      expect((napaka as NapakaApi).podrobnosti).toEqual([
        { pot: "vozlisca.0.slika", sporocilo: expect.any(String) },
      ]);
    }
  });
});
