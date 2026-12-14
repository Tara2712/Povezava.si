import type { Omrezje } from "../sheme/omrezje.js";
import { NapakaApi } from "../vmesna/napake.js";

function brezKoncnihPosevnic(niz: string): string {
  let konec = niz.length;
  while (konec > 0 && niz[konec - 1] === "/") konec--;
  return niz.slice(0, konec);
}

export function preveriSlike(omrezje: Omrezje, uid: string, supabaseUrl: string): void {
  const predpona = `${brezKoncnihPosevnic(supabaseUrl)}/storage/v1/object/public/slike-oseb/${uid}/`;

  const napake = omrezje.vozlisca.flatMap((vozlisce, i) => {
    const slika = vozlisce.slika;
    if (slika == null) return [];
    const datoteka = slika.startsWith(predpona) ? slika.slice(predpona.length) : null;
    if (datoteka && /^[^/?#]+$/.test(datoteka)) return [];
    return [{ pot: `vozlisca.${i}.slika`, sporocilo: "Slika mora biti naložena v vašo mapo v Supabase Storage." }];
  });

  if (napake.length > 0) {
    throw new NapakaApi(400, "NEDOVOLJENA_SLIKA", "Omrežje vsebuje sliko z nedovoljenega naslova.", napake);
  }
}