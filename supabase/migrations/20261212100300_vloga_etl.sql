BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'etl') THEN
        CREATE ROLE etl NOLOGIN NOINHERIT;
    END IF;
END
$$;

ALTER FUNCTION silver.osvezi_podjetja() SECURITY DEFINER;
ALTER FUNCTION gold.osvezi_podjetja()   SECURITY DEFINER;
ALTER FUNCTION silver.osvezi_poslance() SECURITY DEFINER;
ALTER FUNCTION gold.osvezi_politike()   SECURITY DEFINER;

REVOKE ALL ON FUNCTION silver.osvezi_podjetja() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION gold.osvezi_podjetja()   FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION silver.osvezi_poslance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION gold.osvezi_politike()   FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA bronze, silver, gold TO etl;

GRANT EXECUTE ON FUNCTION silver.osvezi_podjetja() TO etl;
GRANT EXECUTE ON FUNCTION gold.osvezi_podjetja()   TO etl;
GRANT EXECUTE ON FUNCTION silver.osvezi_poslance() TO etl;
GRANT EXECUTE ON FUNCTION gold.osvezi_politike()   TO etl;

GRANT SELECT, INSERT, UPDATE ON bronze.opsi TO etl;
GRANT SELECT, INSERT, UPDATE ON bronze.zajemi, bronze.preverjanja TO etl;
GRANT SELECT, INSERT, UPDATE ON bronze.xml_viri TO etl;
GRANT SELECT, INSERT, UPDATE ON bronze.drzavni_zbor_zajemi TO etl;
GRANT SELECT, INSERT, DELETE ON silver.dz_osebe TO etl;

GRANT USAGE ON ALL SEQUENCES IN SCHEMA bronze TO etl;
GRANT USAGE ON SEQUENCE silver.dz_osebe_id_seq TO etl;

DROP POLICY IF EXISTS "ETL: polni dostop" ON bronze.opsi;
CREATE POLICY "ETL: polni dostop" ON bronze.opsi
    FOR ALL TO etl USING (true) WITH CHECK (true);

COMMIT;
