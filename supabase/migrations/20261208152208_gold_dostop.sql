BEGIN;

GRANT USAGE ON SCHEMA gold TO anon;

DROP POLICY IF EXISTS "Javno branje politikov" ON gold.politiki;
CREATE POLICY "Javno branje politikov"
    ON gold.politiki
    FOR SELECT
    TO anon
    USING (true);

DROP POLICY IF EXISTS "Javno branje podjetij" ON gold.podjetja;
CREATE POLICY "Javno branje podjetij"
    ON gold.podjetja
    FOR SELECT
    TO anon
    USING (true);

DROP POLICY IF EXISTS "Javno branje podjetnikov" ON gold.podjetniki;
CREATE POLICY "Javno branje podjetnikov"
    ON gold.podjetniki
    FOR SELECT
    TO anon
    USING (true);

GRANT SELECT ON gold.politiki, gold.podjetja, gold.podjetniki TO anon;

COMMIT;

NOTIFY pgrst, 'reload schema';