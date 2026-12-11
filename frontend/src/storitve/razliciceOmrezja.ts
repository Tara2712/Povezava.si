import { pridobiSupabaseUporabnika } from "../supabase";
import type { PodatkiOmrezja } from "../podatki/omrezje";

export type VsebinaRazlicice = Omit<PodatkiOmrezja, "javno">;

export interface RazlicicaOmrezja {
  id: number;
  shranjeno: string;
  vsebina: VsebinaRazlicice;
}

interface RazlicicaVrstica {
  id: number;
  shranjeno_ob: string;
  naslov: string;
  zapiski: string | null;
  vozlisca: PodatkiOmrezja["vozlisca"] | null;
  povezave: PodatkiOmrezja["povezave"] | null;
  opombe: PodatkiOmrezja["opombe"] | null;
}

export async function pridobiRazlicice(omrezjeId: string): Promise<RazlicicaOmrezja[]> {
  const { data, error } = await pridobiSupabaseUporabnika()
    .schema("gold")
    .from("omrezja_razlicice")
    .select("id, shranjeno_ob, naslov, zapiski, vozlisca, povezave, opombe")
    .eq("omrezje_id", omrezjeId)
    .order("shranjeno_ob", { ascending: false })
    .order("id", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((vrstica: RazlicicaVrstica) => ({
    id: vrstica.id,
    shranjeno: vrstica.shranjeno_ob,
    vsebina: {
      naslov: vrstica.naslov,
      zapiski: vrstica.zapiski ?? "",
      vozlisca: vrstica.vozlisca ?? [],
      povezave: vrstica.povezave ?? [],
      opombe: vrstica.opombe ?? [],
    },
  }));
}
