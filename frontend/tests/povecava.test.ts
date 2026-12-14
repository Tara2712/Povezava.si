import { describe, expect, it } from "vitest";
import { NAJMANJSA_POVECAVA, NAJVECJA_POVECAVA, omejiPovecavo } from "../src/komponente/omrezje/povecavaPlatna";
import { robPlatna } from "../src/hooks/usePovecava";

describe("omejiPovecavo", () => {
  it.each([
    [1, 1],
    [1.234, 1.23],
    [0.1, NAJMANJSA_POVECAVA],
    [5, NAJVECJA_POVECAVA],
  ])("%f → %f", (vhod, izhod) => {
    expect(omejiPovecavo(vhod)).toBe(izhod);
  });
});

describe("robPlatna", () => {
  it("pri povečavi 1 ali več ni roba", () => {
    expect(robPlatna({ sirina: 800, visina: 600 }, 1)).toEqual({ x: 0, y: 0 });
    expect(robPlatna({ sirina: 800, visina: 600 }, 2)).toEqual({ x: 0, y: 0 });
  });

  it("pri pomanjšanju doda rob sorazmerno z velikostjo", () => {
    expect(robPlatna({ sirina: 800, visina: 600 }, 0.5)).toEqual({ x: 400, y: 300 });
  });
});
