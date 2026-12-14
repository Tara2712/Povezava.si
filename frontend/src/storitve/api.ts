import { avtentikacija } from "../firebase";

function brezKoncnihPosevnic(niz: string): string {
  let konec = niz.length;
  while (konec > 0 && niz[konec - 1] === "/") konec--;
  return niz.slice(0, konec);
}

const API_URL = brezKoncnihPosevnic(import.meta.env.VITE_API_URL ?? "");

const CAS_CAKANJA_MS = 60_000;

export class NapakaApi extends Error {
  readonly status: number;
  readonly koda: string;
  readonly podrobnosti?: unknown;
  readonly code: string;

  constructor(status: number, koda: string, sporocilo: string, podrobnosti?: unknown) {
    super(sporocilo);
    this.name = "NapakaApi";
    this.status = status;
    this.koda = koda;
    this.podrobnosti = podrobnosti;
    this.code = status === 401 ? "PGRST301" : status === 404 ? "PGRST116" : koda;
  }
}

interface MoznostiKlica {
  metoda?: "GET" | "POST" | "PUT";
  telo?: unknown;
  prijava?: "obvezna" | "ce-je";
}

interface TeloNapake {
  napaka?: { koda?: string; sporocilo?: string; podrobnosti?: unknown };
}

export async function jePrijavljen(): Promise<boolean> {
  await avtentikacija.authStateReady();
  return avtentikacija.currentUser !== null;
}

export async function klicApi<T>(
  pot: string,
  { metoda = "GET", telo, prijava = "obvezna" }: MoznostiKlica = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error("Manjka VITE_API_URL. Preverite datoteko frontend/.env in ponovno zaženite npm run dev.");
  }

  await avtentikacija.authStateReady();
  const zeton = await avtentikacija.currentUser?.getIdToken();
  if (!zeton && prijava === "obvezna") {
    throw new NapakaApi(401, "MANJKA_ZETON", "Za to dejanje se prijavite.");
  }

  const glave: Record<string, string> = {};
  if (zeton) glave.Authorization = `Bearer ${zeton}`;
  if (telo !== undefined) glave["Content-Type"] = "application/json";

  let odgovor: Response;
  try {
    odgovor = await fetch(`${API_URL}${pot}`, {
      method: metoda,
      headers: glave,
      body: telo === undefined ? undefined : JSON.stringify(telo),
      signal: AbortSignal.timeout(CAS_CAKANJA_MS),
    });
  } catch (napaka) {
    const jePotekel = napaka instanceof DOMException && napaka.name === "TimeoutError";
    throw new NapakaApi(
      0,
      jePotekel ? "CAS_POTEKEL" : "NI_POVEZAVE",
      jePotekel ? "Strežnik se ne odziva. Poskusite znova." : "Strežnik ni dosegljiv.",
    );
  }

  const vsebina: unknown = await odgovor.json().catch(() => null);

  if (!odgovor.ok) {
    const napaka = (vsebina as TeloNapake | null)?.napaka;
    throw new NapakaApi(
      odgovor.status,
      napaka?.koda ?? "NAPAKA",
      napaka?.sporocilo ?? "Prišlo je do napake na strežniku.",
      napaka?.podrobnosti,
    );
  }

  return vsebina as T;
}
