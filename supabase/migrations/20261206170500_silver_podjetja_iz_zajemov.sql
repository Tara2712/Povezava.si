BEGIN;

CREATE SCHEMA IF NOT EXISTS silver;

DROP TABLE IF EXISTS silver.podjetja;

CREATE TABLE silver.podjetja (
    maticna_stevilka            BIGINT PRIMARY KEY,

    popolno_ime                 TEXT,
    hseid                       BIGINT,
    pravnoorganizacijska_oblika TEXT,
    registrski_organ            TEXT,
    ulica                       TEXT,
    hisna_st                    TEXT,
    hisna_st_dodatek            TEXT,
    naselje                     TEXT,
    postna_st                   TEXT,
    posta                       TEXT,
    drzava                      TEXT,

    status_zajema               TEXT,   
    telefon                     TEXT,
    email                       TEXT,
    datum_vpisa                 DATE,
    status_aktivnosti           TEXT,
    velikost                    TEXT,
    glavna_dejavnost            TEXT,
    ustanovitelji               TEXT,
    zastopniki                  TEXT
);

CREATE OR REPLACE FUNCTION silver.osvezi_podjetja()
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
    WITH opsi AS (
        SELECT DISTINCT ON (o."Matična številka")
            o."Matična številka"::bigint                           AS maticna_stevilka,
            NULLIF(btrim(o."Popolno ime"::text), '')                 AS popolno_ime,
            o."HSEID"::bigint                                        AS hseid,
            NULLIF(btrim(o."Pravnoorganizacijska oblika"::text), '') AS pravnoorganizacijska_oblika,
            NULLIF(btrim(o."Registrski organ"::text), '')            AS registrski_organ,
            NULLIF(btrim(o."Ulica"::text), '')                       AS ulica,
            NULLIF(btrim(o."Hišna št"::text), '')                    AS hisna_st,
            NULLIF(btrim(o."Hišna št  dodatek"::text), '')           AS hisna_st_dodatek,
            NULLIF(btrim(o."Naselje"::text), '')                     AS naselje,
            NULLIF(btrim(o."Poštna št"::text), '')                   AS postna_st,
            NULLIF(btrim(o."Pošta"::text), '')                       AS posta,
            NULLIF(btrim(o."Država"::text), '')                      AS drzava
        FROM bronze.opsi o
        WHERE o."Matična številka" IS NOT NULL
        ORDER BY o."Matična številka",
                 NULLIF(btrim(o."Popolno ime"::text), '') NULLS LAST,
                 o."HSEID" NULLS LAST
    ),
    zadnji_ok AS (
        SELECT DISTINCT ON (z.kljuc)
            z.kljuc,
            NULLIF(btrim(z.podatki ->> 'telefon'), '')           AS telefon,
            NULLIF(lower(btrim(z.podatki ->> 'email')), '')      AS email,
            -- prvi datum oblike D.M.LLLL -> {dan, mesec, leto}
            regexp_match(
                z.podatki ->> 'datum_vpisa',
                '\m(0?[1-9]|[12][0-9]|3[01])\.\s*(0?[1-9]|1[0-2])\.\s*([12][0-9]{3})\M'
            )::int[]                                             AS dml,
            NULLIF(btrim(z.podatki ->> 'status_aktivnosti'), '') AS status_aktivnosti,
            NULLIF(btrim(z.podatki ->> 'velikost'), '')          AS velikost,
            NULLIF(btrim(z.podatki ->> 'glavna_dejavnost'), '')  AS glavna_dejavnost
        FROM bronze.zajemi z
        WHERE z.vir = 'ajpes'
          AND z.podatki ->> 'status_zajema' = 'ok'
        ORDER BY z.kljuc, z.zajeto_ob DESC, z.id DESC
    ),
    zadnje_osebe AS (
        SELECT DISTINCT ON (z.kljuc)
            z.kljuc,
            NULLIF(btrim(z.podatki ->> 'ustanovitelji'), '') AS ustanovitelji,
            NULLIF(btrim(z.podatki ->> 'zastopniki'), '')    AS zastopniki
        FROM bronze.zajemi z
        WHERE z.vir = 'ajpes'
          AND z.podatki ->> 'status_zajema' = 'ok'
          AND (NULLIF(btrim(z.podatki ->> 'ustanovitelji'), '') IS NOT NULL
            OR NULLIF(btrim(z.podatki ->> 'zastopniki'), '') IS NOT NULL)
        ORDER BY z.kljuc, z.zajeto_ob DESC, z.id DESC
    )
    INSERT INTO silver.podjetja AS s (
        maticna_stevilka, popolno_ime, hseid, pravnoorganizacijska_oblika,
        registrski_organ, ulica, hisna_st, hisna_st_dodatek, naselje,
        postna_st, posta, drzava,
        status_zajema, telefon, email, datum_vpisa, status_aktivnosti,
        velikost, glavna_dejavnost, ustanovitelji, zastopniki
    )
    SELECT
        o.maticna_stevilka, o.popolno_ime, o.hseid, o.pravnoorganizacijska_oblika,
        o.registrski_organ, o.ulica, o.hisna_st, o.hisna_st_dodatek, o.naselje,
        o.postna_st, o.posta, o.drzava,
        p.status,
        a.telefon,
        a.email,
        CASE
            WHEN extract(day FROM make_date(a.dml[3], a.dml[2], 1) + (a.dml[1] - 1)) = a.dml[1]
            THEN make_date(a.dml[3], a.dml[2], 1) + (a.dml[1] - 1)
        END,
        a.status_aktivnosti,
        a.velikost,
        a.glavna_dejavnost,
        os.ustanovitelji,
        os.zastopniki
    FROM opsi o
    LEFT JOIN bronze.preverjanja p
           ON p.vir = 'ajpes' AND p.kljuc = o.maticna_stevilka::text
    LEFT JOIN zadnji_ok a     ON a.kljuc  = o.maticna_stevilka::text
    LEFT JOIN zadnje_osebe os ON os.kljuc = o.maticna_stevilka::text
    ON CONFLICT (maticna_stevilka) DO UPDATE SET
        popolno_ime                 = EXCLUDED.popolno_ime,
        hseid                       = EXCLUDED.hseid,
        pravnoorganizacijska_oblika = EXCLUDED.pravnoorganizacijska_oblika,
        registrski_organ            = EXCLUDED.registrski_organ,
        ulica                       = EXCLUDED.ulica,
        hisna_st                    = EXCLUDED.hisna_st,
        hisna_st_dodatek            = EXCLUDED.hisna_st_dodatek,
        naselje                     = EXCLUDED.naselje,
        postna_st                   = EXCLUDED.postna_st,
        posta                       = EXCLUDED.posta,
        drzava                      = EXCLUDED.drzava,
        status_zajema               = EXCLUDED.status_zajema,
        telefon                     = EXCLUDED.telefon,
        email                       = EXCLUDED.email,
        datum_vpisa                 = EXCLUDED.datum_vpisa,
        status_aktivnosti           = EXCLUDED.status_aktivnosti,
        velikost                    = EXCLUDED.velikost,
        glavna_dejavnost            = EXCLUDED.glavna_dejavnost,
        ustanovitelji               = EXCLUDED.ustanovitelji,
        zastopniki                  = EXCLUDED.zastopniki
    WHERE s.* IS DISTINCT FROM EXCLUDED.*;
$$;

REVOKE ALL ON FUNCTION silver.osvezi_podjetja() FROM PUBLIC;

SELECT silver.osvezi_podjetja();

COMMIT;
