import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  lazniSupabase,
  SUPABASE_URL,
  UID,
  ustvariTestnoAplikacijo,
  VELJAVEN_ZETON,
  veljavnoOmrezje,
} from "./pomocniki.js";

const prijava = { Authorization: `Bearer ${VELJAVEN_ZETON}` };
const ID = "3f1c2a7e-8b4d-4c1e-9f2a-1b2c3d4e5f60";

describe("splošno", () => {
  it("GET /api/zdravje vrne ok", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).get("/api/zdravje");
    expect(odgovor.status).toBe(200);
    expect(odgovor.body.stanje).toBe("ok");
  });

  it("neznana pot vrne 404", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).get("/api/ne-obstaja");
    expect(odgovor.status).toBe(404);
    expect(odgovor.body.napaka.koda).toBe("NI_NAJDENO");
  });
});

describe("prijava (Firebase žeton)", () => {
  it("brez žetona vrne 401 MANJKA_ZETON", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).get("/api/jaz");
    expect(odgovor.status).toBe(401);
    expect(odgovor.body.napaka.koda).toBe("MANJKA_ZETON");
  });

  it("z neveljavnim žetonom vrne 401 NEVELJAVEN_ZETON", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).get("/api/jaz").set("Authorization", "Bearer ponaredek");
    expect(odgovor.status).toBe(401);
    expect(odgovor.body.napaka.koda).toBe("NEVELJAVEN_ZETON");
  });

  it("z veljavnim žetonom vrne podatke uporabnika", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).get("/api/jaz").set(prijava);
    expect(odgovor.status).toBe(200);
    expect(odgovor.body).toEqual({ uid: UID, eposta: "ana@primer.si", epostaPotrjena: true });
  });
});

describe("POST /api/omrezja", () => {
  it("shrani omrežje z žetonom uporabnika in vrne 201", async () => {
    const baza = lazniSupabase({ data: { id: ID }, error: null });
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza.odjemalec }))
      .post("/api/omrezja")
      .set(prijava)
      .send(veljavnoOmrezje());

    expect(odgovor.status).toBe(201);
    expect(odgovor.body).toEqual({ id: ID });
    expect(odgovor.headers.location).toBe(`/api/omrezja/${ID}`);
    expect(baza.zetoni).toEqual([VELJAVEN_ZETON]);
    expect(baza.klici).toContain("from(omrezja)");
  });

  it("brez prijave ne kliče baze", async () => {
    const baza = lazniSupabase();
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza.odjemalec }))
      .post("/api/omrezja")
      .send(veljavnoOmrezje());
    expect(odgovor.status).toBe(401);
    expect(baza.zetoni).toEqual([]);
  });
});

describe("PUT /api/omrezja/:id", () => {
  it("zavrne id, ki ni UUID", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo()).put("/api/omrezja/123").set(prijava).send(veljavnoOmrezje());
    expect(odgovor.status).toBe(400);
  });

  it("tuje ali neobstoječe omrežje vrne 404", async () => {
    const baza = lazniSupabase({ data: null, error: null });
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza.odjemalec }))
      .put(`/api/omrezja/${ID}`)
      .set(prijava)
      .send(veljavnoOmrezje());
    expect(odgovor.status).toBe(404);
  });

  it("posodobi lastno omrežje", async () => {
    const baza = lazniSupabase({ data: { id: ID }, error: null });
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza.odjemalec }))
      .put(`/api/omrezja/${ID}`)
      .set(prijava)
      .send(veljavnoOmrezje());
    expect(odgovor.status).toBe(200);
    expect(baza.klici).toContain(`eq(id,${ID})`);
  });
});

describe("POST /api/omrezja/:id/prijava", () => {
  it("ponovna prijava istega omrežja vrne 409", async () => {
    const baza = lazniSupabase({ data: null, error: { code: "23505" } });
    const odgovor = await request(ustvariTestnoAplikacijo({ supabase: baza.odjemalec }))
      .post(`/api/omrezja/${ID}/prijava`)
      .set(prijava)
      .send({ razlog: "Neresnične navedbe" });
    expect(odgovor.status).toBe(409);
    expect(odgovor.body.napaka.koda).toBe("ZE_PRIJAVLJENO");
  });

  it("prazen razlog vrne 400", async () => {
    const odgovor = await request(ustvariTestnoAplikacijo())
      .post(`/api/omrezja/${ID}/prijava`)
      .set(prijava)
      .send({ razlog: "   " });
    expect(odgovor.status).toBe(400);
  });
});
