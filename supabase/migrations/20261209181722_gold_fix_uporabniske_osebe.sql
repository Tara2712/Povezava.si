BEGIN;

DROP POLICY IF EXISTS "Prijavljeni uporabniki lahko vidijo osebe" ON gold.uporabniske_osebe;
DROP POLICY IF EXISTS "Uporabnik lahko doda svoje osebe" ON gold.uporabniske_osebe;
DROP POLICY IF EXISTS "Uporabnik lahko ureja svoje osebe" ON gold.uporabniske_osebe;
DROP POLICY IF EXISTS "Uporabnik lahko izbriše svoje osebe" ON gold.uporabniske_osebe;

ALTER TABLE gold.uporabniske_osebe
    DROP CONSTRAINT IF EXISTS uporabniske_osebe_uporabnik_id_fkey;

ALTER TABLE gold.uporabniske_osebe
    ALTER COLUMN uporabnik_id TYPE TEXT USING uporabnik_id::TEXT,
    ALTER COLUMN uporabnik_id SET DEFAULT (auth.jwt() ->> 'sub');

ALTER TABLE gold.uporabniske_osebe
    DROP CONSTRAINT IF EXISTS uporabniske_osebe_vnos_omejitve;
ALTER TABLE gold.uporabniske_osebe
    ADD CONSTRAINT uporabniske_osebe_vnos_omejitve CHECK (
        uporabnik_id <> ''
        AND char_length(btrim(ime)) BETWEEN 1 AND 100
        AND char_length(btrim(priimek)) BETWEEN 1 AND 100
        AND char_length(btrim(tip)) BETWEEN 1 AND 50
        AND char_length(poklic) <= 150
        AND char_length(organizacija) <= 200
        AND char_length(kraj) <= 100
        AND char_length(drzava) <= 100
        AND char_length(opis) <= 2000
        AND (vir_url IS NULL OR (char_length(vir_url) <= 500 AND vir_url ~* '^https?://'))
    );

CREATE POLICY "Prijavljeni uporabniki lahko vidijo osebe"
    ON gold.uporabniske_osebe FOR SELECT TO anon, authenticated
    USING ((SELECT auth.jwt() ->> 'sub') IS NOT NULL);

CREATE POLICY "Uporabnik lahko doda svoje osebe"
    ON gold.uporabniske_osebe FOR INSERT TO anon, authenticated
    WITH CHECK (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    );

CREATE POLICY "Uporabnik lahko ureja svoje osebe"
    ON gold.uporabniske_osebe FOR UPDATE TO anon, authenticated
    USING (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    )
    WITH CHECK (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    );

CREATE POLICY "Uporabnik lahko izbriše svoje osebe"
    ON gold.uporabniske_osebe FOR DELETE TO anon, authenticated
    USING (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND uporabnik_id = (SELECT auth.jwt() ->> 'sub')
    );

GRANT USAGE ON SCHEMA gold TO anon;
GRANT SELECT, DELETE ON gold.uporabniske_osebe TO anon;
GRANT INSERT (ime, priimek, tip, datum_rojstva, poklic, organizacija, kraj, drzava, opis, vir_url)
    ON gold.uporabniske_osebe TO anon;
GRANT UPDATE (ime, priimek, tip, datum_rojstva, poklic, organizacija, kraj, drzava, opis, vir_url)
    ON gold.uporabniske_osebe TO anon;

REVOKE INSERT, UPDATE ON gold.uporabniske_osebe FROM authenticated;
GRANT INSERT (ime, priimek, tip, datum_rojstva, poklic, organizacija, kraj, drzava, opis, vir_url)
    ON gold.uporabniske_osebe TO authenticated;
GRANT UPDATE (ime, priimek, tip, datum_rojstva, poklic, organizacija, kraj, drzava, opis, vir_url)
    ON gold.uporabniske_osebe TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
