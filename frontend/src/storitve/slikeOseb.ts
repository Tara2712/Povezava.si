import { avtentikacija } from "../firebase";
import { pridobiSupabaseUporabnika } from "../supabase";
import { DOVOLJENE_VRSTE_SLIK, NAJVECJA_VELIKOST_SLIKE } from "./profil";

const BUCKET_SLIK_OSEB = "slike-oseb";

const KONCNICE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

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
