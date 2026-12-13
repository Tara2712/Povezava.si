BEGIN;

GRANT USAGE ON SCHEMA gold TO service_role;

GRANT SELECT ON gold.politiki, gold.podjetja, gold.podjetniki TO service_role;

GRANT EXECUTE ON FUNCTION gold.vloge_po_imenu(text[]) TO service_role;

COMMIT;