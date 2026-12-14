import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prijava = vi.hoisted(() => ({ zeton: "zeton-123" as string | null }));

vi.mock("../src/firebase", () => ({
  avtentikacija: {
    authStateReady: async () => undefined,
    get currentUser() {
      return prijava.zeton ? { getIdToken: async () => prijava.zeton } : null;
    },
  },
}));

const { klicApi, NapakaApi } = await import("../src/storitve/api");

function odgovor(status: number, telo: unknown) {
  return new Response(JSON.stringify(telo), { status, headers: { "Content-Type": "application/json" } });
}

describe("klicApi", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    prijava.zeton = "zeton-123";
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pošlje žeton in JSON telo na pravi naslov", async () => {
    fetchMock.mockResolvedValue(odgovor(201, { id: "1" }));

    await expect(klicApi("/api/omrezja", { metoda: "POST", telo: { naslov: "A" } })).resolves.toEqual({ id: "1" });

    const [url, moznosti] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/api/omrezja");
    expect(moznosti.method).toBe("POST");
    expect(moznosti.headers).toEqual({ Authorization: "Bearer zeton-123", "Content-Type": "application/json" });
    expect(moznosti.body).toBe(JSON.stringify({ naslov: "A" }));
  });

  it("brez prijave ne kliče strežnika, če je prijava obvezna", async () => {
    prijava.zeton = null;
    await expect(klicApi("/api/jaz")).rejects.toMatchObject({ status: 401, koda: "MANJKA_ZETON" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("401 in 404 dobita kodi, ki ju pričakuje obstoječa koda za Supabase", async () => {
    fetchMock.mockResolvedValueOnce(odgovor(401, {})).mockResolvedValueOnce(odgovor(404, {}));
    await expect(klicApi("/a")).rejects.toMatchObject({ code: "PGRST301" });
    await expect(klicApi("/b")).rejects.toMatchObject({ code: "PGRST116" });
  });

  it("izpad omrežja vrne NI_POVEZAVE", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(klicApi("/api/jaz")).rejects.toMatchObject({ status: 0, koda: "NI_POVEZAVE" });
  });
});
