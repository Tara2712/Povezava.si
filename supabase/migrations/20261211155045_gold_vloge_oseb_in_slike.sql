BEGIN;

CREATE OR REPLACE FUNCTION gold.kljuc_imena(ime text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT string_agg(beseda, ' ' ORDER BY beseda)
    FROM unnest(
        regexp_split_to_array(
            trim(regexp_replace(
                regexp_replace(lower(coalesce(ime, '')), '\([^)]*\)', ' ', 'g'),
                '[^[:alpha:]]+', ' ', 'g'
            )),
            '\s+'
        )
    ) AS beseda
    WHERE beseda <> '';
$$;

CREATE INDEX IF NOT EXISTS ix_gold_politiki_kljuc_imena
    ON gold.politiki (gold.kljuc_imena(polno_ime));

CREATE INDEX IF NOT EXISTS ix_gold_podjetniki_kljuc_imena
    ON gold.podjetniki (gold.kljuc_imena(polno_ime))
    WHERE NOT je_pravna_oseba;

CREATE OR REPLACE FUNCTION gold.vloge_po_imenu(imena text[])
RETURNS TABLE (ime text, vir text, opis text)
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    WITH kljuci AS (
        SELECT DISTINCT i AS ime, gold.kljuc_imena(i) AS kljuc
        FROM unnest(imena) AS i
        WHERE gold.kljuc_imena(i) IS NOT NULL
    ),
    zadetki AS (
        SELECT k.ime, 'politik' AS vir,
               CASE WHEN p.je_poslanec THEN 'Poslanec' ELSE 'Politik' END
                   || coalesce(' · ' || p.poslanska_skupina, '') AS opis
        FROM kljuci k
        JOIN gold.politiki p ON gold.kljuc_imena(p.polno_ime) = k.kljuc
        UNION ALL
        SELECT k.ime, 'podjetnik',
               CASE WHEN pj.vloga = 'ustanovitelj' THEN 'Ustanovitelj'
                    ELSE initcap(coalesce(pj.funkcija, 'zastopnik')) END
                   || coalesce(' · ' || po.popolno_ime, '')
        FROM kljuci k
        JOIN gold.podjetniki pj
          ON gold.kljuc_imena(pj.polno_ime) = k.kljuc AND NOT pj.je_pravna_oseba
        LEFT JOIN gold.podjetja po ON po.maticna_stevilka = pj.maticna_stevilka
    ),
    ostevilceni AS (
        SELECT DISTINCT ime, vir, opis FROM zadetki
    )
    SELECT ime, vir, opis
    FROM (
        SELECT *, row_number() OVER (PARTITION BY ime, vir ORDER BY opis) AS st
        FROM ostevilceni
    ) x
    WHERE st <= 5;
$$;

GRANT EXECUTE ON FUNCTION gold.kljuc_imena(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION gold.vloge_po_imenu(text[]) TO anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'slike-oseb',
    'slike-oseb',
    true,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Slike oseb: branje" ON storage.objects;
CREATE POLICY "Slike oseb: branje"
    ON storage.objects FOR SELECT TO anon, authenticated
    USING (bucket_id = 'slike-oseb');

DROP POLICY IF EXISTS "Slike oseb: nalaganje svoje" ON storage.objects;
CREATE POLICY "Slike oseb: nalaganje svoje"
    ON storage.objects FOR INSERT TO anon, authenticated
    WITH CHECK (
        bucket_id = 'slike-oseb'
        AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND (storage.foldername(name))[1] = (SELECT auth.jwt() ->> 'sub')
    );

DROP POLICY IF EXISTS "Slike oseb: brisanje svoje" ON storage.objects;
CREATE POLICY "Slike oseb: brisanje svoje"
    ON storage.objects FOR DELETE TO anon, authenticated
    USING (
        bucket_id = 'slike-oseb'
        AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND (storage.foldername(name))[1] = (SELECT auth.jwt() ->> 'sub')
    );

COMMIT;

NOTIFY pgrst, 'reload schema';
