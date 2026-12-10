import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from "firebase/auth";
import type { User } from "firebase/auth";
import { pridobiSupabaseUporabnika } from "../supabase";
import type { PodatkiOmrezja } from "../podatki/omrezje";

export const NAJVECJA_VELIKOST_SLIKE = 2 * 1024 * 1024;
export const DOVOLJENE_VRSTE_SLIK = ["image/jpeg", "image/png", "image/webp"];

export function imaGeslo(uporabnik: User): boolean {
  return uporabnik.providerData.some((p) => p.providerId === "password");
}

export function zacetnice(uporabnik: User): string {
  const vir = uporabnik.displayName?.trim() || uporabnik.email || "?";
  const deli = vir.split(/[\s@._-]+/).filter(Boolean);
  const crke = deli.length > 1 ? deli[0][0] + deli[1][0] : vir.slice(0, 2);
  return crke.toUpperCase();
}

async function potrdiGeslo(uporabnik: User, trenutnoGeslo: string) {
  if (!uporabnik.email) throw new Error("Račun nima e-poštnega naslova.");
  const poverilnica = EmailAuthProvider.credential(uporabnik.email, trenutnoGeslo);
  await reauthenticateWithCredential(uporabnik, poverilnica);
}

export async function spremeniGeslo(uporabnik: User, trenutnoGeslo: string, novoGeslo: string) {
  await potrdiGeslo(uporabnik, trenutnoGeslo);
  await updatePassword(uporabnik, novoGeslo);
}


export async function spremeniEposto(uporabnik: User, trenutnoGeslo: string, novaEposta: string) {
  await potrdiGeslo(uporabnik, trenutnoGeslo);
  await verifyBeforeUpdateEmail(uporabnik, novaEposta);
}

const BUCKET_SLIK = "profilne-slike";

function potSlike(uporabnik: User) {
  return `${uporabnik.uid}/slika`;
}


export async function naloziProfilnoSliko(uporabnik: User, datoteka: File) {
  const shramba = pridobiSupabaseUporabnika().storage.from(BUCKET_SLIK);
  const pot = potSlike(uporabnik);

  const { error } = await shramba.upload(pot, datoteka, {
    contentType: datoteka.type,
    upsert: true,
  });
  if (error) throw new Error("NALAGANJE_SLIKE", { cause: error });

  const { data } = shramba.getPublicUrl(pot);
  await updateProfile(uporabnik, { photoURL: `${data.publicUrl}?v=${Date.now()}` });
}

export async function odstraniProfilnoSliko(uporabnik: User) {
  await pridobiSupabaseUporabnika().storage.from(BUCKET_SLIK).remove([potSlike(uporabnik)]);
  await updateProfile(uporabnik, { photoURL: "" });
}

export interface MojeOmrezje {
  id: string;
  naslov: string;
  javno: boolean;
  steviloVozlisc: number;
  ustvarjeno: string;
  posodobljeno: string;
}

interface OmrezjeVrstica {
  id: string;
  naslov: string;
  javno: boolean;
  vozlisca: unknown[] | null;
  ustvarjeno_ob: string;
  posodobljeno_ob: string;
}

export async function pridobiMojaOmrezja(uporabnikId: string): Promise<MojeOmrezje[]> {
  const { data, error } = await pridobiSupabaseUporabnika()
    .schema("gold")
    .from("omrezja")
    .select("id, naslov, javno, vozlisca, ustvarjeno_ob, posodobljeno_ob")
    .eq("avtor_id", uporabnikId)
    .order("posodobljeno_ob", { ascending: false });

  if (error) throw error;

  return (data as OmrezjeVrstica[]).map((vrstica) => ({
    id: vrstica.id,
    naslov: vrstica.naslov,
    javno: vrstica.javno,
    steviloVozlisc: vrstica.vozlisca?.length ?? 0,
    ustvarjeno: vrstica.ustvarjeno_ob,
    posodobljeno: vrstica.posodobljeno_ob,
  }));
}
export async function pridobiOmrezje(id: string): Promise<PodatkiOmrezja> {
  const { data, error } = await pridobiSupabaseUporabnika()
    .schema("gold")
    .from("omrezja")
    .select("naslov, javno, zapiski, vozlisca, povezave, opombe")
    .eq("id", id)
    .single();

  if (error) throw error;

  return data as PodatkiOmrezja;
}
