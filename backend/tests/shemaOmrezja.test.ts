import { describe, expect, it } from "vitest";
import { shemaIdOmrezja, shemaOmrezja } from "../src/sheme/omrezje.js";
import { veljavnoOmrezje } from "./pomocniki.js";

describe("shemaOmrezja", () => {
  it("sprejme veljavno omrežje", () => {
    expect(shemaOmrezja.safeParse(veljavnoOmrezje()).success).toBe(true);
  });

  it("odreže presledke v naslovu in zavrne prazen naslov", () => {
    expect(shemaOmrezja.parse(veljavnoOmrezje({ naslov: "  Moje  " })).naslov).toBe("Moje");
    expect(shemaOmrezja.safeParse(veljavnoOmrezje({ naslov: "   " })).success).toBe(false);
  });

  it("zavrne neznana polja", () => {
    expect(shemaOmrezja.safeParse({ ...veljavnoOmrezje(), lastnik: "nekdo-drug" }).success).toBe(false);
  });

  it("zavrne več kot 300 vozlišč", () => {
    const vozlisca = Array.from({ length: 301 }, (_, i) => ({
      id: `v${i}`,
      ime: "X",
      vrsta: "oseba",
      izvor: "uporabnik",
      x: 0,
      y: 0,
    }));
    expect(shemaOmrezja.safeParse(veljavnoOmrezje({ vozlisca })).success).toBe(false);
  });
});

describe("shemaIdOmrezja", () => {
  it("sprejme samo UUID", () => {
    expect(shemaIdOmrezja.safeParse({ id: "3f1c2a7e-8b4d-4c1e-9f2a-1b2c3d4e5f60" }).success).toBe(true);
    expect(shemaIdOmrezja.safeParse({ id: "1 OR 1=1" }).success).toBe(false);
  });
});
