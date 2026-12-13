import { existsSync } from "node:fs";
import { ustvariAplikacijo } from "./app.js";
import { preberiKonfiguracijo } from "./konfiguracija.js";
import { ustvariFirebasePreverjanje } from "./storitve/firebase.js";
import { ustvariRegister } from "./storitve/register.js";
import { ustvariOdjemalcaUporabnika } from "./storitve/supabase.js";
import { ustvariDnevnik } from "./vmesna/belezenje.js";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

try {
  const konfiguracija = preberiKonfiguracijo();
  const dnevnik = ustvariDnevnik(konfiguracija);

  const app = ustvariAplikacijo(konfiguracija, {
    dnevnik,
    preveriIdZeton: ustvariFirebasePreverjanje(konfiguracija.FIREBASE_PROJECT_ID),
    supabase: ustvariOdjemalcaUporabnika(konfiguracija),
    register: ustvariRegister(konfiguracija),
  });

  app.listen(konfiguracija.PORT, (napaka) => {
    if (napaka) {
      console.error(`Strežnika ni mogoče zagnati: ${napaka.message}`);
      process.exit(1);
    }
    dnevnik.info(`Strežnik teče na portu ${konfiguracija.PORT} (${konfiguracija.NODE_ENV})`);
  });
} catch (napaka) {
  console.error(napaka instanceof Error ? napaka.message : napaka);
  process.exit(1);
}