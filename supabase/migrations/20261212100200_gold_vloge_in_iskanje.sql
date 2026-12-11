BEGIN;

CREATE OR REPLACE FUNCTION gold.vloge_po_imenu(imena text[])
RETURNS TABLE (ime text, vir text, opis text)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    IF coalesce(cardinality(imena), 0) > 300 THEN
        RAISE EXCEPTION 'Preveč imen (%), največ 300.', cardinality(imena)
            USING ERRCODE = '22023';
    END IF;

    RETURN QUERY
    WITH kljuci AS (
        SELECT DISTINCT i AS ime, gold.kljuc_imena(i) AS kljuc
        FROM unnest(imena) AS i
        WHERE char_length(i) <= 300
          AND gold.kljuc_imena(i) IS NOT NULL
    ),
    zadetki AS (
        SELECT k.ime, 'politik'::text AS vir,
               CASE WHEN p.je_poslanec THEN 'Poslanec' ELSE 'Politik' END
                   || coalesce(' · ' || p.poslanska_skupina, '') AS opis
        FROM kljuci k
        JOIN gold.politiki p ON gold.kljuc_imena(p.polno_ime) = k.kljuc
        UNION ALL
        SELECT k.ime, 'podjetnik'::text,
               CASE WHEN pj.vloga = 'ustanovitelj' THEN 'Ustanovitelj'
                    ELSE initcap(coalesce(pj.funkcija, 'zastopnik')) END
                   || coalesce(' · ' || po.popolno_ime, '')
        FROM kljuci k
        JOIN gold.podjetniki pj
          ON gold.kljuc_imena(pj.polno_ime) = k.kljuc AND NOT pj.je_pravna_oseba
        LEFT JOIN gold.podjetja po ON po.maticna_stevilka = pj.maticna_stevilka
    ),
    ostevilceni AS (
        SELECT DISTINCT z.ime, z.vir, z.opis FROM zadetki z
    )
    SELECT x.ime, x.vir, x.opis
    FROM (
        SELECT o.*, row_number() OVER (PARTITION BY o.ime, o.vir ORDER BY o.opis) AS st
        FROM ostevilceni o
    ) x
    WHERE x.st <= 5;
END;
$$;

GRANT EXECUTE ON FUNCTION gold.vloge_po_imenu(text[]) TO anon, authenticated;

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION gold.iskalni_kljuc(besedilo text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
SET search_path = ''
AS $$
    SELECT lower(extensions.unaccent('extensions.unaccent'::regdictionary, besedilo));
$$;

GRANT EXECUTE ON FUNCTION gold.iskalni_kljuc(text) TO anon, authenticated;

CREATE INDEX IF NOT EXISTS ix_gold_podjetja_iskalni_kljuc
    ON gold.podjetja USING gin (gold.iskalni_kljuc(popolno_ime) extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS ix_gold_politiki_iskalni_kljuc
    ON gold.politiki USING gin (gold.iskalni_kljuc(polno_ime) extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS ix_gold_politiki_priimek_iskalni_kljuc
    ON gold.politiki USING gin (gold.iskalni_kljuc(priimek) extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS ix_gold_podjetniki_iskalni_kljuc
    ON gold.podjetniki USING gin (gold.iskalni_kljuc(polno_ime) extensions.gin_trgm_ops)
    WHERE NOT je_pravna_oseba;

COMMIT;

NOTIFY pgrst, 'reload schema';
