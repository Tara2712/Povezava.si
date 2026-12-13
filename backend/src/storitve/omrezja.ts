import type { SupabaseClient } from "@supabase/supabase-js";
import type { Omrezje, Vozlisce } from "../sheme/omrezje.js";
import { NapakaApi } from "../vmesna/napake.js";
import { napakaBaze } from "./napakeBaze.js";

export async function ustvariOmrezje(odjemalec: SupabaseClient, omrezje: Omrezje): Promise<string> {
  const { data, error } = await odjemalec
    .schema("gold")
    .from("omrezja")
    .insert(omrezje)
    .select("id")
    .single();

  if (error) throw napakaBaze(error, "Omrežje");
  return data.id as string;
}

export async function posodobiOmrezje(odjemalec: SupabaseClient, id: string, omrezje: Omrezje): Promise<void> {
  const { data, error } = await odjemalec
    .schema("gold")
    .from("omrezja")
    .update(omrezje)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw napakaBaze(error, "Omrežje");
  if (!data) throw new NapakaApi(404, "NI_NAJDENO", "Omrežje ne obstaja ali ni vaše.");
}

export async function preberiVozlisca(odjemalec: SupabaseClient, id: string): Promise<Vozlisce[]> {
  const { data, error } = await odjemalec
    .schema("gold")
    .from("omrezja")
    .select("vozlisca")
    .eq("id", id)
    .maybeSingle();

  if (error) throw napakaBaze(error, "Omrežje");
  if (!data) throw new NapakaApi(404, "NI_NAJDENO", "Omrežje ne obstaja ali ni javno.");
  return (data.vozlisca ?? []) as Vozlisce[];
}