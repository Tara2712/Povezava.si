BEGIN;

CREATE OR REPLACE FUNCTION silver.osvezi_poslance()
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
WITH bronze_podatki AS (
    SELECT DISTINCT ON (
        (regexp_match(b.url, '[?&]idOsebe=([^&]+)'))[1],
        (regexp_match(b.url, '[?&]mandatId=([^&]+)'))[1]
    )
        b.id AS bronze_id,
        b.vir,
        b.url,
        b.naslov,
        b.podatki,

        COALESCE(
            NULLIF(TRIM(b.podatki ->> 'ime'), ''),
            NULLIF(TRIM(b.naslov), '')
        ) AS ime,

        (regexp_match(b.url, '[?&]idOsebe=([^&]+)'))[1]
            AS id_osebe,

        (regexp_match(b.url, '[?&]mandatId=([^&]+)'))[1]
            AS mandat_id,

        NULLIF(TRIM(b.podatki ->> 'delovna_telesa'), '')
            AS delovna_telesa,

        NULLIF(TRIM(b.podatki ->> 'mednarodna_dejavnost'), '')
            AS mednarodna_dejavnost,

        NULLIF(TRIM(b.podatki ->> 'poslanec'), '')
            AS poslanec,

        NULLIF(TRIM(b.podatki ->> 'poslanska_pisarna'), '')
            AS poslanska_pisarna,

        NULLIF(TRIM(b.podatki ->> 'url_slike'), '')
            AS url_slike

    FROM bronze.drzavni_zbor_zajemi b

    WHERE
        b.tip_strani = 'profil_poslanca'
        AND b.podatki IS NOT NULL
        AND b.url IS NOT NULL

    ORDER BY
        (regexp_match(b.url, '[?&]idOsebe=([^&]+)'))[1],
        (regexp_match(b.url, '[?&]mandatId=([^&]+)'))[1],
        b.zajeto_ob DESC,
        b.id DESC
),

ocisceni_podatki AS (
    SELECT
        *,

        CASE
            WHEN poslanec ~
                'Datum nastopa funkcije:\s*[0-9]{1,2}\.\s*[0-9]{1,2}\.\s*[0-9]{4}'
            THEN TO_DATE(
                regexp_replace(
                    substring(
                        poslanec
                        FROM 'Datum nastopa funkcije:\s*([0-9]{1,2}\.\s*[0-9]{1,2}\.\s*[0-9]{4})'
                    ),
                    '\s+',
                    '',
                    'g'
                ),
                'DD.MM.YYYY'
            )
            ELSE NULL
        END AS datum_nastopa_funkcije,

        NULLIF(
            TRIM(
                regexp_replace(
                    regexp_replace(
                        poslanec,
                        '^.*Datum nastopa funkcije:\s*[0-9]{1,2}\.\s*[0-9]{1,2}\.\s*[0-9]{4}\s*',
                        ''
                    ),
                    '\s*Volilna enota.*$',
                    ''
                )
            ),
            ''
        ) AS poslanska_skupina,

        NULLIF(
            (regexp_match(poslanec, 'Volilna enota\s*([0-9]+)'))[1],
            ''
        ) AS volilna_enota

    FROM bronze_podatki
)

INSERT INTO silver.drzavni_zbor_poslanci (
    bronze_id,
    ime,
    id_osebe,
    mandat_id,
    delovna_telesa,
    mednarodna_dejavnost,
    datum_nastopa_funkcije,
    poslanska_skupina,
    volilna_enota,
    poslanska_pisarna,
    url_slike,
    profil_url,
    vir
)

SELECT
    bronze_id,
    ime,
    id_osebe,
    mandat_id,
    delovna_telesa,
    mednarodna_dejavnost,
    datum_nastopa_funkcije,
    poslanska_skupina,
    volilna_enota,
    poslanska_pisarna,
    url_slike,
    url,
    vir
FROM ocisceni_podatki
WHERE
    ime IS NOT NULL
    AND id_osebe IS NOT NULL

ON CONFLICT (id_osebe, mandat_id)

DO UPDATE SET
    bronze_id = EXCLUDED.bronze_id,
    ime = EXCLUDED.ime,
    delovna_telesa = EXCLUDED.delovna_telesa,
    mednarodna_dejavnost = EXCLUDED.mednarodna_dejavnost,
    datum_nastopa_funkcije = EXCLUDED.datum_nastopa_funkcije,
    poslanska_skupina = EXCLUDED.poslanska_skupina,
    volilna_enota = EXCLUDED.volilna_enota,
    poslanska_pisarna = EXCLUDED.poslanska_pisarna,
    url_slike = EXCLUDED.url_slike,
    profil_url = EXCLUDED.profil_url,
    vir = EXCLUDED.vir;
$$;

REVOKE ALL ON FUNCTION silver.osvezi_poslance() FROM PUBLIC;

CREATE OR REPLACE FUNCTION gold.osvezi_politike()
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
WITH osebe AS (
    SELECT DISTINCT ON (oseba_sifra) *
    FROM silver.dz_osebe
    WHERE oseba_sifra IS NOT NULL
    ORDER BY oseba_sifra, pridobljeno_ob DESC, id DESC
),
poslanci AS (
    SELECT DISTINCT ON (id_osebe) *
    FROM silver.drzavni_zbor_poslanci
    WHERE id_osebe IS NOT NULL
    ORDER BY id_osebe,
             NULLIF(regexp_replace(mandat_id::text, '\D', '', 'g'), '')::int DESC NULLS LAST,
             bronze_id DESC,
             id DESC
)
INSERT INTO gold.politiki AS g (
    oseba_sifra, ime, priimek, akademski_naziv, polno_ime, spol, je_poslanec,
    mandat_id, poslanska_skupina, delovna_telesa, mednarodna_dejavnost,
    datum_nastopa_funkcije, volilna_enota, okraj_stevilka, okraj_naziv,
    poslanska_pisarna, url_slike, profil_url, www_naslov,
    osebna_izkaznica, dosedanje_delo, konjicki_zanimivosti,
    vir_poslanci, silver_osebe_id, bronze_poslanci_id, sha256, pridobljeno_ob
)
SELECT
    COALESCE(o.oseba_sifra, p.id_osebe),
    o.ime,
    o.priimek,
    o.akademski_naziv,
    p.ime,
    o.spol,
    COALESCE(o.je_poslanec, FALSE),
    p.mandat_id::text,
    p.poslanska_skupina,
    p.delovna_telesa,
    p.mednarodna_dejavnost,
    p.datum_nastopa_funkcije::date,
    COALESCE(p.volilna_enota, o.poslanski_mandat ->> 'POSLANSKI_MANDAT_VOLILNA_ENOTA'),
    o.poslanski_mandat ->> 'POSLANSKI_MANDAT_OKRAJ_STEVILKA',
    o.poslanski_mandat ->> 'POSLANSKI_MANDAT_OKRAJ_NAZIV',
    p.poslanska_pisarna,
    p.url_slike,
    p.profil_url,
    COALESCE(o.www_naslov, o.poslanski_mandat ->> 'POSLANSKI_MANDAT_WWW_NASLOV'),
    NULLIF(o.osebna_izkaznica,     'null'::jsonb),
    NULLIF(o.dosedanje_delo,       'null'::jsonb),
    NULLIF(o.konjicki_zanimivosti, 'null'::jsonb),
    p.vir,
    o.id,
    p.bronze_id,
    o.sha256,
    o.pridobljeno_ob
FROM osebe o
FULL OUTER JOIN poslanci p ON p.id_osebe = o.oseba_sifra
ON CONFLICT (oseba_sifra) DO UPDATE SET
    ime                    = COALESCE(EXCLUDED.ime, g.ime),
    priimek                = COALESCE(EXCLUDED.priimek, g.priimek),
    akademski_naziv        = COALESCE(EXCLUDED.akademski_naziv, g.akademski_naziv),
    polno_ime              = EXCLUDED.polno_ime,
    spol                   = COALESCE(EXCLUDED.spol, g.spol),
    je_poslanec            = EXCLUDED.je_poslanec,
    mandat_id              = EXCLUDED.mandat_id,
    poslanska_skupina      = EXCLUDED.poslanska_skupina,
    delovna_telesa         = EXCLUDED.delovna_telesa,
    mednarodna_dejavnost   = EXCLUDED.mednarodna_dejavnost,
    datum_nastopa_funkcije = EXCLUDED.datum_nastopa_funkcije,
    volilna_enota          = COALESCE(EXCLUDED.volilna_enota, g.volilna_enota),
    okraj_stevilka         = COALESCE(EXCLUDED.okraj_stevilka, g.okraj_stevilka),
    okraj_naziv            = COALESCE(EXCLUDED.okraj_naziv, g.okraj_naziv),
    poslanska_pisarna      = EXCLUDED.poslanska_pisarna,
    url_slike              = EXCLUDED.url_slike,
    profil_url             = EXCLUDED.profil_url,
    www_naslov             = COALESCE(EXCLUDED.www_naslov, g.www_naslov),
    osebna_izkaznica       = COALESCE(EXCLUDED.osebna_izkaznica, g.osebna_izkaznica),
    dosedanje_delo         = COALESCE(EXCLUDED.dosedanje_delo, g.dosedanje_delo),
    konjicki_zanimivosti   = COALESCE(EXCLUDED.konjicki_zanimivosti, g.konjicki_zanimivosti),
    vir_poslanci           = EXCLUDED.vir_poslanci,
    silver_osebe_id        = COALESCE(EXCLUDED.silver_osebe_id, g.silver_osebe_id),
    bronze_poslanci_id     = EXCLUDED.bronze_poslanci_id,
    sha256                 = COALESCE(EXCLUDED.sha256, g.sha256),
    pridobljeno_ob         = COALESCE(EXCLUDED.pridobljeno_ob, g.pridobljeno_ob),
    posodobljeno_ob        = now();

UPDATE gold.politiki g
SET je_poslanec = FALSE,
    posodobljeno_ob = now()
WHERE g.je_poslanec IS DISTINCT FROM FALSE
  AND NOT EXISTS (SELECT 1 FROM silver.dz_osebe o WHERE o.oseba_sifra = g.oseba_sifra);
$$;

REVOKE ALL ON FUNCTION gold.osvezi_politike() FROM PUBLIC;

COMMIT;
