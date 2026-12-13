import { z } from "./zod.js";

const id = z.string().min(1).max(100);
const barva = z.enum(["rdeca", "rumena", "zelena", "modra"]).nullish();

export const shemaVozlisca = z.strictObject({
  id,
  ime: z.string().max(300),
  vrsta: z.enum(["oseba", "podjetje"]),
  izvor: z.enum(["baza", "uporabnik"]),
  x: z.number(),
  y: z.number(),
  slika: z.string().max(500).nullish(),
  barva,
});

export const shemaPovezave = z.strictObject({
  id,
  izVozliscaId: id,
  vVozlisceId: id,
  oznaka: z.string().max(200),
});

export const shemaOpombe = z.strictObject({
  id,
  vozlisceId: id,
  besedilo: z.string().max(2000),
  x: z.number(),
  y: z.number(),
  barva,
});

const NAJVEC_BAJTOV = 500_000;

export const shemaOmrezja = z
  .strictObject({
    naslov: z.string().trim().min(1).max(120),
    javno: z.boolean(),
    zapiski: z.string().max(20_000),
    vozlisca: z.array(shemaVozlisca).max(300),
    povezave: z.array(shemaPovezave).max(1000),
    opombe: z.array(shemaOpombe).max(300),
  })
  .refine(
    (o) =>
      Buffer.byteLength(JSON.stringify([o.vozlisca, o.povezave, o.opombe])) <= NAJVEC_BAJTOV,
    { message: "Omrežje je preveliko (največ 500 kB).", path: ["vozlisca"] },
  );

export type Omrezje = z.infer<typeof shemaOmrezja>;
export type Vozlisce = z.infer<typeof shemaVozlisca>;

export const shemaIdOmrezja = z.object({ id: z.uuid() });