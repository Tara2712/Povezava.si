CREATE TABLE IF NOT EXISTS gold.podjetja (
    LIKE silver.podjetja INCLUDING ALL
);

CREATE OR REPLACE FUNCTION gold.osvezi_podjetja()
RETURNS void
LANGUAGE sql
AS $$
    INSERT INTO gold.podjetja
    SELECT * FROM silver.podjetja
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

REVOKE ALL ON FUNCTION gold.osvezi_podjetja() FROM PUBLIC;

ALTER TABLE gold.podjetja ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Prijavljeni uporabniki lahko berejo javna podjetja"
    ON gold.podjetja
    FOR SELECT
    TO authenticated
    USING (true);

GRANT USAGE ON SCHEMA gold TO authenticated;
GRANT SELECT ON gold.podjetja TO authenticated;

SELECT gold.osvezi_podjetja();