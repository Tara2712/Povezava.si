BEGIN;

CREATE TABLE IF NOT EXISTS gold.podjetniki (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    maticna_stevilka BIGINT  NOT NULL
        REFERENCES gold.podjetja (maticna_stevilka) ON DELETE CASCADE,
    polno_ime        TEXT    NOT NULL,
    vloga            TEXT    NOT NULL CHECK (vloga IN ('ustanovitelj', 'zastopnik')),
    funkcija         TEXT,               
    je_pravna_oseba  BOOLEAN NOT NULL,   

    CONSTRAINT uq_podjetniki
        UNIQUE NULLS NOT DISTINCT (maticna_stevilka, vloga, polno_ime, funkcija)
);

CREATE INDEX IF NOT EXISTS ix_podjetniki_polno_ime
    ON gold.podjetniki (lower(polno_ime));

ALTER TABLE gold.podjetniki ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Prijavljeni uporabniki lahko berejo podjetnike" ON gold.podjetniki;
CREATE POLICY "Prijavljeni uporabniki lahko berejo podjetnike"
    ON gold.podjetniki
    FOR SELECT
    TO authenticated
    USING (true);

GRANT SELECT ON gold.podjetniki TO authenticated;

ALTER TABLE gold.podjetja
    DROP COLUMN IF EXISTS ustanovitelji,
    DROP COLUMN IF EXISTS zastopniki;

ALTER TABLE gold.podjetja
    ALTER COLUMN datum_vpisa TYPE DATE USING NULL::date;

CREATE OR REPLACE FUNCTION gold.osvezi_podjetja()
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
    INSERT INTO gold.podjetja AS g (
        maticna_stevilka, popolno_ime, hseid, pravnoorganizacijska_oblika,
        registrski_organ, ulica, hisna_st, hisna_st_dodatek, naselje,
        postna_st, posta, drzava,
        status_zajema, telefon, email, datum_vpisa, status_aktivnosti,
        velikost, glavna_dejavnost
    )
    SELECT
        maticna_stevilka, popolno_ime, hseid, pravnoorganizacijska_oblika,
        registrski_organ, ulica, hisna_st, hisna_st_dodatek, naselje,
        postna_st, posta, drzava,
        status_zajema, telefon, email, datum_vpisa, status_aktivnosti,
        velikost, glavna_dejavnost
    FROM silver.podjetja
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
        glavna_dejavnost            = EXCLUDED.glavna_dejavnost
    WHERE g.* IS DISTINCT FROM EXCLUDED.*;

    WITH surovo AS (
        SELECT s.maticna_stevilka, 'ustanovitelj' AS vloga,
               btrim(regexp_replace(x, '\s+', ' ', 'g')) AS zapis
        FROM silver.podjetja s, unnest(string_to_array(s.ustanovitelji, '|')) AS x
        UNION ALL
        SELECT s.maticna_stevilka, 'zastopnik',
               btrim(regexp_replace(x, '\s+', ' ', 'g'))
        FROM silver.podjetja s, unnest(string_to_array(s.zastopniki, '|')) AS x
    ),
    s_funkcijo AS (
        SELECT *,
            CASE WHEN vloga = 'zastopnik'
                 THEN substring(zapis FROM ',\s*([[:lower:]][^,.]*)$')
            END AS funkcija
        FROM surovo
    ),
    z_imenom AS (
        SELECT maticna_stevilka, vloga, funkcija,
            btrim(CASE WHEN funkcija IS NULL THEN zapis
                       ELSE regexp_replace(zapis, ',[^,]*$', '')
                  END, ' ,') AS polno_ime
        FROM s_funkcijo
    ),
    novi AS (
        SELECT DISTINCT maticna_stevilka, vloga, funkcija, polno_ime,
            -- s.p. je fizična oseba
            polno_ime !~* '\ms\.\s*p\.?$'
            AND (
                polno_ime !~ ' '
                OR polno_ime ~* '\m(d\.\s*o\.\s*o|d\.\s*d|d\.\s*n\.\s*o|k\.\s*d|z\.\s*[ob]\.\s*o|a\.\s*s|s\.\s*r\.\s*o|s\.?\s*r\.?\s*l|s\.\s*p\.\s*a|s\.\s*a|s\.a\.?\s*r\.?\s*l|b\.\s*v|n\.\s*v|c\.\s*v|u\.\s*a|l\.\s*l\.\s*c|m\.\s*b\.\s*h)\M'
                OR polno_ime ~* '\m(doo|gmbh|mbh|ag|kg|ltd|limited|llc|inc|plc|sa|sarl|srl|spa|bv|nv|kft|zrt|ab|as|a/s|oy|se|aktiebolag|holdings?|group|grupa|invest|investments?|international|cooperativa)\M'
                OR polno_ime ~* '(gesellschaft|\m(občina|republika|ministrstvo|vlada|državni|univerza|fakulteta|inštitut|zavod|šola|muzej|knjižnica|vrtec|banka|društvo|zveza|zbornica|skupnost|agencija|sklad|center|družba|podjetje|župnija|škofija|sindikat|zadruga)\M)'
            ) AS je_pravna_oseba
        FROM z_imenom
        WHERE polno_ime <> ''
          AND polno_ime !~* 'ni vpisan'   
    ),
    odstranjeni AS (
        DELETE FROM gold.podjetniki p
        WHERE EXISTS (SELECT 1 FROM silver.podjetja s
                      WHERE s.maticna_stevilka = p.maticna_stevilka)
          AND NOT EXISTS (SELECT 1 FROM novi n
                          WHERE n.maticna_stevilka = p.maticna_stevilka
                            AND n.vloga = p.vloga
                            AND n.polno_ime = p.polno_ime
                            AND n.funkcija IS NOT DISTINCT FROM p.funkcija)
    )
    INSERT INTO gold.podjetniki AS p
        (maticna_stevilka, vloga, funkcija, polno_ime, je_pravna_oseba)
    SELECT maticna_stevilka, vloga, funkcija, polno_ime, je_pravna_oseba
    FROM novi
    ON CONFLICT ON CONSTRAINT uq_podjetniki DO UPDATE SET
        je_pravna_oseba = EXCLUDED.je_pravna_oseba
    WHERE p.je_pravna_oseba <> EXCLUDED.je_pravna_oseba;
$$;

REVOKE ALL ON FUNCTION gold.osvezi_podjetja() FROM PUBLIC;

SELECT gold.osvezi_podjetja();

COMMIT;
