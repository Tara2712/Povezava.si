import { z } from "./zod.js";

export const shemaIskanja = z.object({
  q: z.string().trim().min(2).max(100),
  vrsta: z.enum(["osebe", "podjetja"]),
});

export const shemaPodrobnosti = z.strictObject({
  maticne: z.array(z.number().int().positive()).max(300).default([]),
  podjetniki: z.array(z.number().int().positive()).max(300).default([]),
  imena: z.array(z.string().trim().min(1).max(300)).max(100).default([]),
});