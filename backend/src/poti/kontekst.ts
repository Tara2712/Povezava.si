import type { RequestHandler } from "express";
import type { OdjemalecUporabnika } from "../storitve/supabase.js";
import type { Register } from "../storitve/register.js";
import type { Omejitve } from "../vmesna/omejitevHitrosti.js";

export interface KontekstPoti {
  zahtevajPrijavo: RequestHandler;
  neobveznaPrijava: RequestHandler;
  omejitve: Omejitve;
  supabase: OdjemalecUporabnika;
  register: Register;
  supabaseUrl: string;
}