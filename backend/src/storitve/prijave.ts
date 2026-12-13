import type { SupabaseClient } from "@supabase/supabase-js";
import { NapakaApi } from "../vmesna/napake.js";
import { napakaBaze } from "./napakeBaze.js";

export async function prijaviOmrezje(odjemalec: SupabaseClient, omrezjeId: string, razlog: string): Promise<void> {
  const { error } = await odjemalec
    .schema("gold")
    .from("prijave_omrezij")
    .insert({ omrezje_id: omrezjeId, razlog });

  if (!error) return;

  if (error.code === "23505") {
    throw new NapakaApi(409, "ZE_PRIJAVLJENO", "To omrežje ste že prijavili.");
  }
  if (error.code === "42501") {
    throw new NapakaApi(404, "NI_NAJDENO", "Omrežje ne obstaja ali ga ni mogoče prijaviti.");
  }
  throw napakaBaze(error, "Prijava");
}