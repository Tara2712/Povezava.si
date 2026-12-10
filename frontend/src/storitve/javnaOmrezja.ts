import { pridobiSupabase } from "../supabase";
import type { OpombaOmrezja, PovezavaOmrezja, Vozlisce } from "../podatki/omrezje";

export interface JavnoOmrezje {
  id: string;
  naslov: string;
  avtorId: string;
  avtorIme: string;
  steviloVozlisc: number;
  steviloPovezav: number;
  vozlisca: Vozlisce[];
  povezave: PovezavaOmrezja[];
  opombe: OpombaOmrezja[];
  zapiski: string;
  ustvarjeno: string;
  posodobljeno: string;
}

interface JavnoOmrezjeVrstica {
  id: string;
  naslov: string;
  avtor_id: string;
  avtor_ime: string | null;
  vozlisca: Vozlisce[] | null;
  povezave: PovezavaOmrezja[] | null;
  opombe: OpombaOmrezja[] | null;
  zapiski: string | null;
  ustvarjeno_ob: string;
  posodobljeno_ob: string;
}

export async function pridobiJavnaOmrezja(): Promise<JavnoOmrezje[]> {
  const { data, error } = await pridobiSupabase()
    .schema("gold")
    .from("omrezja")
    .select("id, naslov, avtor_id, avtor_ime, vozlisca, povezave, opombe, zapiski, ustvarjeno_ob, posodobljeno_ob")
    .eq("javno", true)
    .order("posodobljeno_ob", { ascending: false });

  if (error) throw error;

  return (data as JavnoOmrezjeVrstica[]).map((vrstica) => ({
    id: vrstica.id,
    naslov: vrstica.naslov,
    avtorId: vrstica.avtor_id,
    avtorIme: vrstica.avtor_ime?.trim() || "Neznan avtor",
    steviloVozlisc: vrstica.vozlisca?.length ?? 0,
    steviloPovezav: vrstica.povezave?.length ?? 0,
    vozlisca: vrstica.vozlisca ?? [],
    povezave: vrstica.povezave ?? [],
    opombe: vrstica.opombe ?? [],
    zapiski: vrstica.zapiski?.trim() ?? "",
    ustvarjeno: vrstica.ustvarjeno_ob,
    posodobljeno: vrstica.posodobljeno_ob,
  }));
}
