BEGIN;

CREATE INDEX IF NOT EXISTS ix_gold_omrezja_javna_vozlisca
    ON gold.omrezja USING gin (vozlisca jsonb_path_ops)
    WHERE javno;

CREATE OR REPLACE FUNCTION gold.je_v_javnem_omrezju(id_vozlisca text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM gold.omrezja o
        WHERE o.javno
          AND o.vozlisca @> jsonb_build_array(jsonb_build_object('id', id_vozlisca))
    );
$$;

REVOKE ALL ON FUNCTION gold.je_v_javnem_omrezju(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION gold.je_v_javnem_omrezju(text) TO anon, authenticated;

DROP POLICY IF EXISTS "Prijavljeni uporabniki lahko vidijo osebe" ON gold.uporabniske_osebe;
DROP POLICY IF EXISTS "Avtor in javna omrezja: branje oseb" ON gold.uporabniske_osebe;
CREATE POLICY "Avtor in javna omrezja: branje oseb"
    ON gold.uporabniske_osebe FOR SELECT TO anon, authenticated
    USING (
        ((SELECT auth.jwt() ->> 'sub') IS NOT NULL
         AND uporabnik_id = (SELECT auth.jwt() ->> 'sub'))
        OR gold.je_v_javnem_omrezju('uporabnik-' || id)
    );

DROP POLICY IF EXISTS "Prijavljeni uporabniki lahko vidijo podjetja" ON gold.uporabniska_podjetja;
DROP POLICY IF EXISTS "Avtor in javna omrezja: branje podjetij" ON gold.uporabniska_podjetja;
CREATE POLICY "Avtor in javna omrezja: branje podjetij"
    ON gold.uporabniska_podjetja FOR SELECT TO anon, authenticated
    USING (
        ((SELECT auth.jwt() ->> 'sub') IS NOT NULL
         AND uporabnik_id = (SELECT auth.jwt() ->> 'sub'))
        OR gold.je_v_javnem_omrezju('uporabnik-podjetje-' || id)
    );

COMMIT;

NOTIFY pgrst, 'reload schema';
