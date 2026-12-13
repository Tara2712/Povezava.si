import { z } from "zod";

const shemaOkolja = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  FIREBASE_PROJECT_ID: z.string().min(1),

  CORS_IZVORI: z
    .string()
    .default("http://localhost:5173")
    .transform((niz) =>
      niz
        .split(",")
        .map((izvor) => izvor.trim())
        .filter(Boolean),
    ),
  
  ZAUPAJ_PROXYJU: z.coerce.number().int().min(0).default(0),
});

export type Konfiguracija = z.infer<typeof shemaOkolja>;

export function preberiKonfiguracijo(okolje: NodeJS.ProcessEnv = process.env): Konfiguracija {
  const rezultat = shemaOkolja.safeParse(okolje);

  if (!rezultat.success) {
    const napake = rezultat.error.issues
      .map((tezava) => `  - ${tezava.path.join(".")}: ${tezava.message}`)
      .join("\n");
    throw new Error(`Napačne spremenljivke okolja:\n${napake}`);
  }

  return rezultat.data;
}