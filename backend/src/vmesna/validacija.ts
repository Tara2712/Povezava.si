import type { z } from "zod";
import { NapakaApi } from "./napake.js";

export function razcleni<S extends z.ZodType>(shema: S, vrednost: unknown): z.output<S> {
  const rezultat = shema.safeParse(vrednost);
  if (!rezultat.success) {
    throw new NapakaApi(
      400,
      "NEVELJAVNI_PODATKI",
      "Podatki niso veljavni.",
      rezultat.error.issues.map((tezava) => ({
        pot: tezava.path.join("."),
        sporocilo: tezava.message,
      })),
    );
  }
  return rezultat.data;
}