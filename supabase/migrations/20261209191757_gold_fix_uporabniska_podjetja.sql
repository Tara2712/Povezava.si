BEGIN;

DROP POLICY IF EXISTS "Prijavljeni uporabniki lahko vidijo podjetja" ON gold.uporabniska_podjetja;
DROP POLICY IF EXISTS "Uporabnik lahko doda svoja podjetja" ON gold.uporabniska_podjetja;
DROP POLICY IF EXISTS "Uporabnik lahko ureja svoja podjetja" ON gold.uporabniska_podjetja;
DROP POLICY IF EXISTS "Uporabnik lahko izbriše svoja podjetja" ON gold.uporabniska_podjetja;

ALTER TABLE gold.uporabniska_podjetja
    DROP CONSTRAINT IF EXISTS uporabniska_podjetja_uporabnik_id_fkey;

ALTER TABLE gold.uporabniska_podjetja
    ALTER COLUMN uporabnik_id TYPE TEXT USING uporabnik_id::TEXT,
    ALTER COLUMN uporabnik_id SET DEFAULT (auth.jwt() ->> 'sub');

ALTER TABLE gold.uporabniska_podjetja
    DROP CONSTRAINT IF EXISTS uporabniska_podjetja_vnos_omejitve;
ALTER TABLE gold.uporabniska_podjetja
    ADD CONSTRAINT uporabniska_podjetja_vnos_omejitve CHECK (
        uporabnik_id <> ''
        AND char_length(btrim(naziv)) BETWEEN 1 AND 200
        AND char_length(maticna_stevilka) <= 20
        AND char_length(davcna_stevilka) <= 20
        AND char_length(dejavnost) <= 200
        AND char_length(opis) <= 2000
        AND char_length(naslov) <= 200
        AND char_length(posta) <= 20
        AND char_length(kraj) <= 100
        AND char_length(drzava) <= 100
        AND char_length(telefon) <= 50
        AND (email IS NULL OR (char_length(email) <= 200 AND email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'))
        AND (spletna_stran IS NULL OR (char_length(spletna_stran) <= 500 AND spletna_stran ~* '^https?://'))
        AND (vir_url IS NULL OR (char_length(vir_url) <= 500 AND vir_url ~* '^https?://'))
    );

CREATE POLICY "Prijavljeni uporabniki lahko vidijo podjetja"
    ON gold.uporabniska_podjetja FOR SELECT TO anon, authenticated
    USING ((SELECT auth.jwt() ->> 'sub') IS NOT NULL);

CREATE POLICY "Uporabnik lahko doda svoja podjetja"
    ON gold.uporabniska_podjetja FOR INSERT TO anon, authenticated
    WITH CHECK (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    );

CREATE POLICY "Uporabnik lahko ureja svoja podjetja"
    ON gold.uporabniska_podjetja FOR UPDATE TO anon, authenticated
    USING (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    )
    WITH CHECK (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    );

CREATE POLICY "Uporabnik lahko izbriše svoja podjetja"
    ON gold.uporabniska_podjetja FOR DELETE TO anon, authenticated
    USING (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    );

GRANT USAGE ON SCHEMA gold TO anon;
GRANT SELECT, DELETE ON gold.uporabniska_podjetja TO anon;

REVOKE INSERT, UPDATE ON gold.uporabniska_podjetja FROM authenticated;

GRANT INSERT (naziv, maticna_stevilka, davcna_stevilka, dejavnost, opis, naslov, posta, kraj,
              drzava, spletna_stran, email, telefon, vir_url)
    ON gold.uporabniska_podjetja TO anon, authenticated;
GRANT UPDATE (naziv, maticna_stevilka, davcna_stevilka, dejavnost, opis, naslov, posta, kraj,
              drzava, spletna_stran, email, telefon, vir_url)
    ON gold.uporabniska_podjetja TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
