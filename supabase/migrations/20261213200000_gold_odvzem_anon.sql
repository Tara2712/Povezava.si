BEGIN;

DROP POLICY IF EXISTS "Javno branje podjetnikov" ON gold.podjetniki;
DROP POLICY IF EXISTS "Prijavljeni uporabniki lahko berejo podjetnike" ON gold.podjetniki;

REVOKE ALL ON gold.podjetniki FROM PUBLIC, anon, authenticated;
GRANT SELECT ON gold.podjetniki TO service_role;

REVOKE ALL ON FUNCTION gold.vloge_po_imenu(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION gold.vloge_po_imenu(text[]) TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';