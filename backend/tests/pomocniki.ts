import { pino } from "pino";
import { ustvariAplikacijo, type Odvisnosti } from "../src/app.js";
import { preberiKonfiguracijo } from "../src/konfiguracija.js";
import type { Register } from "../src/storitve/register.js";
import type { OdjemalecUporabnika } from "../src/storitve/supabase.js";

export const SUPABASE_URL = "https://test.supabase.co";
export const VELJAVEN_ZETON = "veljaven-zeton";
export const UID = "uporabnik-1";

export const konfiguracija = preberiKonfiguracijo({
  NODE_ENV: "test",
  SUPABASE_URL,
  SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  FIREBASE_PROJECT_ID: "projekt",
  CORS_IZVORI: "https://povezava.test",
});

export interface OdgovorBaze {
  data: unknown;
  error: { code?: string; message?: string } | null;
}

export interface LazniSupabase {
  odjemalec: OdjemalecUporabnika;
  zetoni: (string | null)[];
  klici: string[];
}

export type Odgovarjalec = OdgovorBaze | ((zeton: string | null, klici: string[]) => OdgovorBaze);

export function lazniSupabase(odgovor: Odgovarjalec = { data: null, error: null }): LazniSupabase {
  const zetoni: (string | null)[] = [];
  const klici: string[] = [];

  function veriga(zeton: string | null): unknown {
    const lastni: string[] = [];
    const proxy: unknown = new Proxy(
      {},
      {
        get(_cilj, ime) {
          if (ime === "then") {
            return (razresi: (v: OdgovorBaze) => unknown) =>
              razresi(typeof odgovor === "function" ? odgovor(zeton, lastni) : odgovor);
          }
          return (...argumenti: unknown[]) => {
            const klic = `${String(ime)}(${argumenti.map((a) => (typeof a === "string" ? a : "…")).join(",")})`;
            lastni.push(klic);
            klici.push(klic);
            return proxy;
          };
        },
      },
    );
    return proxy;
  }

  const odjemalec = ((zeton: string | null) => {
    zetoni.push(zeton);
    return veriga(zeton);
  }) as unknown as OdjemalecUporabnika;
  return { odjemalec, zetoni, klici };
}

export const prazenRegister: Register = {
  vlogePoImenu: async () => [],
  isciPodjetnike: async () => [],
  ustanoviteljiPodjetij: async () => [],
  podjetnikiPoId: async () => [],
};

export function ustvariTestnoAplikacijo(spremembe: Partial<Odvisnosti> = {}) {
  return ustvariAplikacijo(konfiguracija, {
    dnevnik: pino({ level: "silent" }),
    preveriIdZeton: async (zeton) => {
      if (zeton !== VELJAVEN_ZETON) throw new Error("neveljaven");
      return { uid: UID, email: "ana@primer.si", email_verified: true };
    },
    supabase: lazniSupabase().odjemalec,
    register: prazenRegister,
    ...spremembe,
  });
}

export function veljavnoOmrezje(spremembe: Record<string, unknown> = {}) {
  return {
    naslov: "Testno omrežje",
    javno: false,
    zapiski: "",
    vozlisca: [
      { id: "a", ime: "Ana Novak", vrsta: "oseba", izvor: "uporabnik", x: 0, y: 0, slika: null, barva: null },
      { id: "b", ime: "Podjetje d.o.o.", vrsta: "podjetje", izvor: "baza", x: 100, y: 50 },
    ],
    povezave: [{ id: "p1", izVozliscaId: "a", vVozlisceId: "b", oznaka: "direktorica" }],
    opombe: [],
    ...spremembe,
  };
}
