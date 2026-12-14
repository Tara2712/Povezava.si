import { FirebaseError } from "firebase/app";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/firebase", () => ({ avtentikacija: {} }));

const { besediloNapake } = await import("../src/storitve/avtentikacija");

describe("besediloNapake", () => {
  it.each([
    ["auth/invalid-credential", "Napačna e-pošta ali geslo."],
    ["auth/wrong-password", "Napačna e-pošta ali geslo."],
    ["auth/email-already-in-use", "Račun s to e-pošto že obstaja."],
    ["auth/weak-password", "Geslo je prekratko (najmanj 6 znakov)."],
    ["auth/popup-closed-by-user", "Prijava je bila prekinjena."],
  ])("%s", (koda, sporocilo) => {
    expect(besediloNapake(new FirebaseError(koda, "x"))).toBe(sporocilo);
  });

  it("ne razkrije neznane napake Firebase", () => {
    expect(besediloNapake(new FirebaseError("auth/internal-error", "interne podrobnosti"))).toBe(
      "Prišlo je do napake. Poskusite znova.",
    );
  });

  it("prepozna napako pri nalaganju slike", () => {
    expect(besediloNapake(new Error("NALAGANJE_SLIKE"))).toBe("Nalaganje slike ni uspelo. Poskusite znova.");
  });
});
