BEGIN;

CREATE OR REPLACE FUNCTION gold.iskalne_besede(niz text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT coalesce(array_agg(beseda ORDER BY char_length(beseda) DESC, beseda), '{}')
    FROM unnest(
        regexp_split_to_array(gold.iskalni_kljuc(coalesce(niz, '')), '[^[:alnum:]]+')
    ) AS beseda
    WHERE beseda <> '';
$$;


CREATE OR REPLACE FUNCTION gold.vsebuje_besede(besedilo text, besede text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
    SELECT NOT EXISTS (
        SELECT 1 FROM unnest(besede) AS b
        WHERE gold.iskalni_kljuc(besedilo) NOT LIKE '%' || b || '%'
    );
$$;

CREATE OR REPLACE FUNCTION gold.isci_podjetja(niz text, meja int DEFAULT 8)
RETURNS TABLE (maticna_stevilka bigint, popolno_ime text, naselje text)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    stevke text := regexp_replace(coalesce(niz, ''), '\s', '', 'g');
    besede text[] := gold.iskalne_besede(niz);
    najvec int := least(greatest(coalesce(meja, 8), 1), 50);
    faktor bigint;
BEGIN
    IF stevke ~ '^[0-9]{1,10}$' THEN
        faktor := (10::numeric ^ (10 - char_length(stevke)))::bigint;
        RETURN QUERY
            SELECT p.maticna_stevilka, p.popolno_ime, p.naselje
            FROM gold.podjetja p
            WHERE p.maticna_stevilka >= stevke::bigint * faktor
              AND p.maticna_stevilka < (stevke::bigint + 1) * faktor
            ORDER BY p.maticna_stevilka
            LIMIT najvec;
    ELSIF cardinality(besede) > 0 THEN
        RETURN QUERY
            SELECT p.maticna_stevilka, p.popolno_ime, p.naselje
            FROM gold.podjetja p
            WHERE gold.iskalni_kljuc(p.popolno_ime) LIKE '%' || besede[1] || '%'
              AND gold.vsebuje_besede(p.popolno_ime, besede)
            ORDER BY p.popolno_ime
            LIMIT najvec;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION gold.isci_politike(niz text, meja int DEFAULT 8)
RETURNS TABLE (oseba_sifra text, polno_ime text, poslanska_skupina text)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    besede text[] := gold.iskalne_besede(niz);
    najvec int := least(greatest(coalesce(meja, 8), 1), 50);
BEGIN
    IF cardinality(besede) = 0 THEN
        RETURN;
    END IF;

    RETURN QUERY
        SELECT p.oseba_sifra,
               coalesce(p.polno_ime, nullif(trim(concat_ws(' ', p.ime, p.priimek)), ''), p.oseba_sifra),
               p.poslanska_skupina
        FROM gold.politiki p
        WHERE gold.vsebuje_besede(coalesce(p.polno_ime, concat_ws(' ', p.ime, p.priimek)), besede)
        ORDER BY p.priimek NULLS LAST, p.ime
        LIMIT najvec;
END;
$$;

CREATE OR REPLACE FUNCTION gold.isci_podjetnike(niz text, meja int DEFAULT 8)
RETURNS TABLE (id bigint, polno_ime text, vloga text, funkcija text, podjetje text)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    besede text[] := gold.iskalne_besede(niz);
    najvec int := least(greatest(coalesce(meja, 8), 1), 50);
BEGIN
    IF cardinality(besede) = 0 THEN
        RETURN;
    END IF;

    RETURN QUERY
        SELECT pj.id, pj.polno_ime, pj.vloga, pj.funkcija, po.popolno_ime
        FROM gold.podjetniki pj
        LEFT JOIN gold.podjetja po ON po.maticna_stevilka = pj.maticna_stevilka
        WHERE NOT pj.je_pravna_oseba
          AND gold.iskalni_kljuc(pj.polno_ime) LIKE '%' || besede[1] || '%'
          AND gold.vsebuje_besede(pj.polno_ime, besede)
        ORDER BY pj.polno_ime
        LIMIT najvec;
END;
$$;

CREATE OR REPLACE FUNCTION gold.ustanovitelji_podjetij(maticne bigint[])
RETURNS TABLE (maticna_stevilka bigint, polno_ime text)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    IF coalesce(cardinality(maticne), 0) > 300 THEN
        RAISE EXCEPTION 'Preveč matičnih številk (%), največ 300.', cardinality(maticne)
            USING ERRCODE = '22023';
    END IF;

    RETURN QUERY
        SELECT pj.maticna_stevilka, pj.polno_ime
        FROM gold.podjetniki pj
        WHERE pj.vloga = 'ustanovitelj'
          AND pj.maticna_stevilka = ANY (maticne)
        ORDER BY pj.polno_ime;
END;
$$;

CREATE OR REPLACE FUNCTION gold.podjetniki_po_id(ids bigint[])
RETURNS TABLE (id bigint, vloga text, funkcija text, podjetje text)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    IF coalesce(cardinality(ids), 0) > 300 THEN
        RAISE EXCEPTION 'Preveč podjetnikov (%), največ 300.', cardinality(ids)
            USING ERRCODE = '22023';
    END IF;

    RETURN QUERY
        SELECT pj.id, pj.vloga, pj.funkcija, po.popolno_ime
        FROM gold.podjetniki pj
        LEFT JOIN gold.podjetja po ON po.maticna_stevilka = pj.maticna_stevilka
        WHERE pj.id = ANY (ids);
END;
$$;

REVOKE ALL ON FUNCTION gold.iskalne_besede(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.vsebuje_besede(text, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.isci_podjetja(text, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.isci_politike(text, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.isci_podjetnike(text, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.ustanovitelji_podjetij(bigint[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION gold.podjetniki_po_id(bigint[]) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION gold.iskalne_besede(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION gold.vsebuje_besede(text, text[]) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION gold.isci_podjetja(text, int) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION gold.isci_politike(text, int) TO anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION gold.isci_podjetnike(text, int) TO service_role;
GRANT EXECUTE ON FUNCTION gold.ustanovitelji_podjetij(bigint[]) TO service_role;
GRANT EXECUTE ON FUNCTION gold.podjetniki_po_id(bigint[]) TO service_role;

GRANT EXECUTE ON FUNCTION gold.iskalni_kljuc(text) TO service_role;
GRANT EXECUTE ON FUNCTION gold.kljuc_imena(text) TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';