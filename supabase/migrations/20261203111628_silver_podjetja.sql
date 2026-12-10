CREATE TABLE IF NOT EXISTS silver.podjetja (
    maticna_stevilka BIGINT PRIMARY KEY,
    popolno_ime TEXT,
    hseid BIGINT,
    pravnoorganizacijska_oblika TEXT,
    registrski_organ TEXT,
    ulica TEXT,
    hisna_st TEXT,
    hisna_st_dodatek TEXT,
    naselje TEXT,
    postna_st TEXT,
    posta TEXT,
    drzava TEXT,

    status_zajema TEXT,
    telefon TEXT,
    email TEXT,
    datum_vpisa TEXT,
    status_aktivnosti TEXT,
    velikost TEXT,
    glavna_dejavnost TEXT,
    ustanovitelji TEXT,
    zastopniki TEXT
);

CREATE OR REPLACE FUNCTION silver.osvezi_podjetja()
RETURNS void
LANGUAGE sql
AS $$
    INSERT INTO silver.podjetja
    SELECT
        o."Matična številka",
        o."Popolno ime",
        o."HSEID",
        o."Pravnoorganizacijska oblika",
        o."Registrski organ",
        o."Ulica",
        o."Hišna št",
        o."Hišna št  dodatek",
        o."Naselje",
        o."Poštna št",
        o."Pošta",
        o."Država",
        a."Status zajema",
        a."Telefon",
        a."Email",
        a."Datum vpisa",
        a."Status aktivnosti",
        a."Velikost",
        a."Glavna dejavnost",
        a."Ustanovitelji",
        a."Zastopniki"
    FROM bronze.opsi o
    LEFT JOIN bronze.podjetja_ajpes a
        ON a."Matična številka podjetja" = o."Matična številka"
    ON CONFLICT (maticna_stevilka) DO UPDATE SET
        popolno_ime = EXCLUDED.popolno_ime,
        hseid = EXCLUDED.hseid,
        pravnoorganizacijska_oblika = EXCLUDED.pravnoorganizacijska_oblika,
        registrski_organ = EXCLUDED.registrski_organ,
        ulica = EXCLUDED.ulica,
        hisna_st = EXCLUDED.hisna_st,
        hisna_st_dodatek = EXCLUDED.hisna_st_dodatek,
        naselje = EXCLUDED.naselje,
        postna_st = EXCLUDED.postna_st,
        posta = EXCLUDED.posta,
        drzava = EXCLUDED.drzava,
        status_zajema = EXCLUDED.status_zajema,
        telefon = EXCLUDED.telefon,
        email = EXCLUDED.email,
        datum_vpisa = EXCLUDED.datum_vpisa,
        status_aktivnosti = EXCLUDED.status_aktivnosti,
        velikost = EXCLUDED.velikost,
        glavna_dejavnost = EXCLUDED.glavna_dejavnost,
        ustanovitelji = EXCLUDED.ustanovitelji,
        zastopniki = EXCLUDED.zastopniki;
$$;

SELECT silver.osvezi_podjetja();