import { z } from "./zod.js";

export const shemaPrijave = z.strictObject({
  razlog: z.string().trim().min(1).max(500),
});