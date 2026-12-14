import { avtentikacija } from "../firebase";
import { pridobiSupabaseUporabnika } from "../supabase";
import { DOVOLJENE_VRSTE_SLIK, NAJVECJA_VELIKOST_SLIKE } from "./profil";

const BUCKET_SLIK_OSEB = "slike-oseb";
const OZNAKA_POTI = `/storage/v1/object/public/${BUCKET_SLIK_OSEB}/`;
const VELIKOST_STRANI = 1000;
const NAJVEC_ZA_BRISANJE = 100;
const NAJMANJSA_STAROST_MS = 24 * 60 * 60 * 1000;
const PREMOR_MED_CISCENJI_MS = 60 * 1000;

const KONCNICE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface VrsticaVozlisc {
  vozlisca: { slika?: string | null }[] | null;
}

let zadnjeCiscenje = 0;

export async function naloziSlikoOsebe(datoteka: File): Promise<string> {
  if (!DOVOLJENE_VRSTE_SLIK.includes(datoteka.type)) {
    throw new Error("Dovoljene so slike JPG, PNG ali WebP.");
  }
  if (datoteka.size > NAJVECJA_VELIKOST_SLIKE) {
    throw new Error("Slika je prevelika (največ 2 MB).");
  }

  const uid = avtentikacija.currentUser?.uid;
  if (!uid) throw new Error("Za nalaganje slike se prijavite.");

  const shramba = pridobiSupabaseUporabnika().storage.from(BUCKET_SLIK_OSEB);
  const pot = `${uid}/${crypto.randomUUID()}.${KONCNICE[datoteka.type]}`;

  const { error } = await shramba.upload(pot, datoteka, { contentType: datoteka.type });
  if (error) throw new Error("Slike ni bilo mogoče naložiti.", { cause: error });

  return shramba.getPublicUrl(pot).data.publicUrl;
}

function lastnaPot(url: string, uid: string): string | null {
  const zacetek = url.indexOf(OZNAKA_POTI);
  if (zacetek < 0) return null;
  const pot = decodeURIComponent(url.slice(zacetek + OZNAKA_POTI.length).split(/[?#]/)[0]);
  return pot.startsWith(`${uid}/`) ? pot : null;
}

async function vseVrstice(
  poizvedba: (od: number, do_: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>,
): Promise<VrsticaVozlisc[]> {
  const vrstice: VrsticaVozlisc[] = [];
  for (let od = 0; ; od += VELIKOST_STRANI) {
    const { data, error } = await poizvedba(od, od + VELIKOST_STRANI - 1);
    if (error) throw error;
    const stran = (data ?? []) as VrsticaVozlisc[];
    vrstice.push(...stran);
    if (stran.length < VELIKOST_STRANI) return vrstice;
  }
}

async function uporabljenePoti(uid: string): Promise<Set<string>> {
  const gold = pridobiSupabaseUporabnika().schema("gold");
  const [omrezja, razlicice] = await Promise.all([
    vseVrstice((od, do_) =>
      gold.from("omrezja").select("vozlisca").eq("avtor_id", uid).order("id").range(od, do_),
    ),
    vseVrstice((od, do_) =>
      gold.from("omrezja_razlicice").select("vozlisca").order("id").range(od, do_),
    ),
  ]);

  const poti = new Set<string>();
  for (const vrstica of [...omrezja, ...razlicice]) {
    for (const vozlisce of vrstica.vozlisca ?? []) {
      const pot = vozlisce.slika ? lastnaPot(vozlisce.slika, uid) : null;
      if (pot) poti.add(pot);
    }
  }
  return poti;
}

async function shranjenePoti(uid: string): Promise<{ pot: string; ustvarjeno: string | null }[]> {
  const shramba = pridobiSupabaseUporabnika().storage.from(BUCKET_SLIK_OSEB);
  const datoteke: { pot: string; ustvarjeno: string | null }[] = [];

  for (let od = 0; ; od += VELIKOST_STRANI) {
    const { data, error } = await shramba.list(uid, { limit: VELIKOST_STRANI, offset: od });
    if (error) throw error;
    for (const datoteka of data ?? []) {
      if (datoteka.id) datoteke.push({ pot: `${uid}/${datoteka.name}`, ustvarjeno: datoteka.created_at });
    }
    if ((data ?? []).length < VELIKOST_STRANI) return datoteke;
  }
}

export async function pocistiNeuporabljeneSlike(): Promise<void> {
  const uid = avtentikacija.currentUser?.uid;
  const zdaj = Date.now();
  if (!uid || zdaj - zadnjeCiscenje < PREMOR_MED_CISCENJI_MS) return;
  zadnjeCiscenje = zdaj;

  const [uporabljene, datoteke] = await Promise.all([uporabljenePoti(uid), shranjenePoti(uid)]);
  const zaBrisanje = datoteke
    .filter(({ pot, ustvarjeno }) => {
      const starost = ustvarjeno ? zdaj - Date.parse(ustvarjeno) : 0;
      return !uporabljene.has(pot) && starost > NAJMANJSA_STAROST_MS;
    })
    .map(({ pot }) => pot);

  const shramba = pridobiSupabaseUporabnika().storage.from(BUCKET_SLIK_OSEB);
  for (let i = 0; i < zaBrisanje.length; i += NAJVEC_ZA_BRISANJE) {
    const { error } = await shramba.remove(zaBrisanje.slice(i, i + NAJVEC_ZA_BRISANJE));
    if (error) throw error;
  }
}
