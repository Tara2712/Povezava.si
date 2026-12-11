BEGIN;

DROP TRIGGER IF EXISTS trg_omrezja_posodobljeno ON gold.omrezja;

CREATE OR REPLACE FUNCTION gold.je_dovoljena_slika(url text, avtor text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT url IS NULL
        OR (
            char_length(url) <= 500
            AND url ~ ('^(https://(rhmyvnmsglmpwezeberp|jixzigfflwsxerngyjqm)\.supabase\.co'
                       '|http://(127\.0\.0\.1|localhost):54321)'
                       '/storage/v1/object/public/slike-oseb/[^/?#]+/[^/?#]+$')
            AND split_part(substring(url FROM '/slike-oseb/(.*)$'), '/', 1) = avtor
        );
$$;

CREATE OR REPLACE FUNCTION gold.je_veljavna_barva(barva jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT barva IS NULL
        OR barva = 'null'::jsonb
        OR (barva #>> '{}') IN ('rdeca', 'rumena', 'zelena', 'modra');
$$;

CREATE OR REPLACE FUNCTION gold.ima_samo_kljuce(e jsonb, dovoljeni text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT NOT EXISTS (
        SELECT 1 FROM jsonb_object_keys(e) AS k WHERE k <> ALL (dovoljeni)
    );
$$;

CREATE OR REPLACE FUNCTION gold.je_niz(v jsonb, min_dolzina int, max_dolzina int)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT coalesce(
        jsonb_typeof(v) = 'string'
        AND char_length(v #>> '{}') BETWEEN min_dolzina AND max_dolzina,
        false
    );
$$;

CREATE OR REPLACE FUNCTION gold.preveri_vozlisca(vozlisca jsonb, avtor text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT jsonb_typeof(vozlisca) = 'array'
       AND jsonb_array_length(vozlisca) <= 300
       AND NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(vozlisca) AS e
            WHERE NOT coalesce(
                jsonb_typeof(e) = 'object'
                AND gold.ima_samo_kljuce(e, ARRAY['id', 'ime', 'vrsta', 'izvor', 'x', 'y', 'slika', 'barva'])
                AND gold.je_niz(e -> 'id', 1, 100)
                AND gold.je_niz(e -> 'ime', 0, 300)
                AND (e ->> 'vrsta') IN ('oseba', 'podjetje')
                AND (e ->> 'izvor') IN ('baza', 'uporabnik')
                AND jsonb_typeof(e -> 'x') = 'number'
                AND jsonb_typeof(e -> 'y') = 'number'
                AND gold.je_veljavna_barva(e -> 'barva')
                AND (
                    e -> 'slika' IS NULL
                    OR e -> 'slika' = 'null'::jsonb
                    OR (jsonb_typeof(e -> 'slika') = 'string'
                        AND gold.je_dovoljena_slika(e ->> 'slika', avtor))
                ),
                false
            )
       );
$$;

CREATE OR REPLACE FUNCTION gold.preveri_povezave(povezave jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT jsonb_typeof(povezave) = 'array'
       AND jsonb_array_length(povezave) <= 1000
       AND NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(povezave) AS e
            WHERE NOT coalesce(
                jsonb_typeof(e) = 'object'
                AND gold.ima_samo_kljuce(e, ARRAY['id', 'izVozliscaId', 'vVozlisceId', 'oznaka'])
                AND gold.je_niz(e -> 'id', 1, 100)
                AND gold.je_niz(e -> 'izVozliscaId', 1, 100)
                AND gold.je_niz(e -> 'vVozlisceId', 1, 100)
                AND gold.je_niz(e -> 'oznaka', 0, 200),
                false
            )
       );
$$;

CREATE OR REPLACE FUNCTION gold.preveri_opombe(opombe jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT jsonb_typeof(opombe) = 'array'
       AND jsonb_array_length(opombe) <= 300
       AND NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(opombe) AS e
            WHERE NOT coalesce(
                jsonb_typeof(e) = 'object'
                AND gold.ima_samo_kljuce(e, ARRAY['id', 'vozlisceId', 'besedilo', 'x', 'y', 'barva'])
                AND gold.je_niz(e -> 'id', 1, 100)
                AND gold.je_niz(e -> 'vozlisceId', 1, 100)
                AND gold.je_niz(e -> 'besedilo', 0, 2000)
                AND jsonb_typeof(e -> 'x') = 'number'
                AND jsonb_typeof(e -> 'y') = 'number'
                AND gold.je_veljavna_barva(e -> 'barva'),
                false
            )
       );
$$;

ALTER TABLE gold.omrezja DROP CONSTRAINT IF EXISTS omrezja_vozlisca_vsebina;
ALTER TABLE gold.omrezja ADD CONSTRAINT omrezja_vozlisca_vsebina
    CHECK (gold.preveri_vozlisca(vozlisca, avtor_id));

ALTER TABLE gold.omrezja DROP CONSTRAINT IF EXISTS omrezja_povezave_vsebina;
ALTER TABLE gold.omrezja ADD CONSTRAINT omrezja_povezave_vsebina
    CHECK (gold.preveri_povezave(povezave));

ALTER TABLE gold.omrezja DROP CONSTRAINT IF EXISTS omrezja_opombe_vsebina;
ALTER TABLE gold.omrezja ADD CONSTRAINT omrezja_opombe_vsebina
    CHECK (gold.preveri_opombe(opombe));

ALTER TABLE gold.omrezja DROP CONSTRAINT IF EXISTS omrezja_velikost;
ALTER TABLE gold.omrezja ADD CONSTRAINT omrezja_velikost
    CHECK (octet_length(vozlisca::text) + octet_length(povezave::text)
           + octet_length(opombe::text) <= 500000);

COMMIT;
