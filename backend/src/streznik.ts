import { existsSync } from "node:fs";
import { ustvariAplikacijo } from "./app.js";
import { preberiKonfiguracijo } from "./konfiguracija.js";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

try {
  const konfiguracija = preberiKonfiguracijo();

  ustvariAplikacijo(konfiguracija).listen(konfiguracija.PORT, (napaka) => {
    if (napaka) {
      console.error(`Strežnika ni mogoče zagnati: ${napaka.message}`);
      process.exit(1);
    }
    console.log(`Strežnik teče na portu ${konfiguracija.PORT} (${konfiguracija.NODE_ENV})`);
  });
} catch (napaka) {
  console.error(napaka instanceof Error ? napaka.message : napaka);
  process.exit(1);
}