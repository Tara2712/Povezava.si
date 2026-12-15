import { describe, expect, it } from "vitest";
import { napakaBaze } from "../src/storitve/napakeBaze.js";
import { NapakaApi } from "../src/vmesna/napake.js";

describe("napakaBaze", () => {
  it.each([
    ["23514", 400, "ZAVRNILA_BAZA"],
    ["22023", 400, "ZAVRNILA_BAZA"],
    ["22P02", 400, "NEVELJAVNI_PODATKI"],
    ["42501", 403, "NI_DOVOLJENJA"],
  ])("koda %s postane %i %s", (koda, status, opis) => {
    const napaka = napakaBaze({ code: koda }, "Omrežje");
    expect(napaka).toBeInstanceOf(NapakaApi);
    expect((napaka as NapakaApi).status).toBe(status);
    expect((napaka as NapakaApi).koda).toBe(opis);
  });

  it("neznano napako vrne kot notranjo napako brez podrobnosti baze", () => {
    const napaka = napakaBaze({ code: "XX000", message: "skrivnost" }, "Omrežje");
    expect(napaka).not.toBeInstanceOf(NapakaApi);
    expect(napaka.message).not.toContain("skrivnost");
  });
});
