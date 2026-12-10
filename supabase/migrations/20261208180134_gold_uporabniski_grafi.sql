BEGIN;

DROP POLICY IF EXISTS "Avtor in javna omrezja: branje" ON gold.omrezja;
CREATE POLICY "Avtor in javna omrezja: branje"
    ON gold.omrezja FOR SELECT TO anon, authenticated
    USING (
        javno
        OR ((SELECT auth.jwt() ->> 'sub') IS NOT NULL
            AND avtor_id = (SELECT auth.jwt() ->> 'sub'))
    );

DROP POLICY IF EXISTS "Avtor lahko doda omrezje" ON gold.omrezja;
CREATE POLICY "Avtor lahko doda omrezje"
    ON gold.omrezja FOR INSERT TO anon, authenticated
    WITH CHECK (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND avtor_id = (SELECT auth.jwt() ->> 'sub')
    );

DROP POLICY IF EXISTS "Avtor lahko ureja svoje omrezje" ON gold.omrezja;
CREATE POLICY "Avtor lahko ureja svoje omrezje"
    ON gold.omrezja FOR UPDATE TO anon, authenticated
    USING (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND avtor_id = (SELECT auth.jwt() ->> 'sub')
    )
    WITH CHECK (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND avtor_id = (SELECT auth.jwt() ->> 'sub')
    );

DROP POLICY IF EXISTS "Avtor lahko izbrise svoje omrezje" ON gold.omrezja;
CREATE POLICY "Avtor lahko izbrise svoje omrezje"
    ON gold.omrezja FOR DELETE TO anon, authenticated
    USING (
        (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND avtor_id = (SELECT auth.jwt() ->> 'sub')
    );

GRANT USAGE ON SCHEMA gold TO anon;
GRANT SELECT, DELETE ON gold.omrezja TO anon;
GRANT INSERT (naslov, javno, zapiski, vozlisca, povezave, opombe) ON gold.omrezja TO anon;
GRANT UPDATE (naslov, javno, zapiski, vozlisca, povezave, opombe) ON gold.omrezja TO anon;

COMMIT;

NOTIFY pgrst, 'reload schema';