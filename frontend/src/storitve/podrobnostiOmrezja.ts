import { pridobiSupabaseUporabnika } from "../supabase";
import type { PodatkiOmrezja } from "../podatki/omrezje";

export interface PodrobnostiOmrezja {
  id: string;
  avtorId: string;
  avtorIme: string;
  ustvarjeno: string;
  posodobljeno: string;
  podatki: PodatkiOmrezja;
}

interface PodrobnostiVrstica {
  id: string;
  avtor_id: string;
  avtor_ime: string | null;
  naslov: string;
  javno: boolean;
  zapiski: string | null;
  vozlisca: PodatkiOmrezja["vozlisca"] | null;
  povezave: PodatkiOmrezja["povezave"] | null;
  opombe: PodatkiOmrezja["opombe"] | null;
  ustvarjeno_ob: string;
  posodobljeno_ob: string;
}

export async function pridobiOmrezjePoId(id: string): Promise<PodrobnostiOmrezja> {
  const { data, error } = await pridobiSupabaseUporabnika()
    .schema("gold")
    .from("omrezja")
    .select(
      "id, avtor_id, avtor_ime, naslov, javno, zapiski, vozlisca, povezave, opombe, ustvarjeno_ob, posodobljeno_ob",
    )
    .eq("id", id)
    .single();

  if (error) throw error;

  const vrstica = data as PodrobnostiVrstica;

  return {
    id: vrstica.id,
    avtorId: vrstica.avtor_id,
    avtorIme: vrstica.avtor_ime?.trim() || "Neznan avtor",
    ustvarjeno: vrstica.ustvarjeno_ob,
    posodobljeno: vrstica.posodobljeno_ob,
    podatki: {
      naslov: vrstica.naslov,
      javno: vrstica.javno,
      zapiski: vrstica.zapiski ?? "",
      vozlisca: vrstica.vozlisca ?? [],
      povezave: vrstica.povezave ?? [],
      opombe: vrstica.opombe ?? [],
    },
  };
}
