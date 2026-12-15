import type { User } from "firebase/auth";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/supabase", () => ({ pridobiSupabaseUporabnika: vi.fn() }));

const { imaGeslo, zacetnice } = await import("../src/storitve/profil");

function uporabnik(lastnosti: Partial<User>): User {
  return { displayName: null, email: null, providerData: [], ...lastnosti } as User;
}

describe("zacetnice", () => {
  it.each([
    [{ displayName: "Ana Novak" }, "AN"],
    [{ displayName: "  ana  " }, "AN"],
    [{ email: "janez.kranjski@primer.si" }, "JK"],
    [{}, "?"],
  ])("%o → %s", (lastnosti, pricakovano) => {
    expect(zacetnice(uporabnik(lastnosti))).toBe(pricakovano);
  });
});

describe("imaGeslo", () => {
  it("loči prijavo z geslom od prijave z Googlom", () => {
    const zGeslom = uporabnik({ providerData: [{ providerId: "password" }] as User["providerData"] });
    const zGooglom = uporabnik({ providerData: [{ providerId: "google.com" }] as User["providerData"] });
    expect(imaGeslo(zGeslom)).toBe(true);
    expect(imaGeslo(zGooglom)).toBe(false);
  });
});
