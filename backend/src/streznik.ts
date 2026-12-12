import { ustvariAplikacijo } from "./app.js";

const PORT = Number(process.env.PORT) || 3000;

ustvariAplikacijo().listen(PORT, () => {
  console.log(`Strežnik teče na portu ${PORT}`);
});