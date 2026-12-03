-- Migracija: združitev silver.dz_osebe in silver.drzavni_zbor_poslanci v eno tabelo gold.dz_osebe
-- Zrnatost: ENA vrstica na osebo (oseba_sifra). Ponovni zagon je varen (upsert).
--
-- Pravila proti podvajanju:
--   * dz_osebe: če je oseba iz več prenosov/virov, se vzame najnovejši zapis (pridobljeno_ob, id)
--   * drzavni_zbor_poslanci: če ima oseba več vrstic (več prenosov ali mandatov),
--     se vzame najvišji mandat_id in znotraj njega najnovejši bronze_id
--   * PRIMARY KEY na oseba_sifra + preverjanje na koncu (transakcija se razveljavi ob napaki)

BEGIN;

CREATE SCHEMA IF NOT EXISTS gold;

CREATE TABLE IF NOT EXISTS gold.politiki (
    oseba_sifra            TEXT PRIMARY KEY,          
    ime                    TEXT,                      
    priimek                TEXT,
    akademski_naziv        TEXT,
    polno_ime              TEXT,                      
    spol                   TEXT,
    je_poslanec            BOOLEAN,
    mandat_id              TEXT,
    poslanska_skupina      TEXT,
    delovna_telesa         TEXT,
    mednarodna_dejavnost   TEXT,
    datum_nastopa_funkcije DATE,
    volilna_enota          TEXT,
    okraj_stevilka         TEXT,
    okraj_naziv            TEXT,
    poslanska_pisarna      TEXT,
    url_slike              TEXT,
    profil_url             TEXT,
    www_naslov             TEXT,
    osebna_izkaznica       JSONB,                     
    dosedanje_delo         JSONB,
    konjicki_zanimivosti   JSONB,
    vir_poslanci           TEXT,
    silver_osebe_id        BIGINT,                    
    bronze_poslanci_id     BIGINT,                    
    sha256                 TEXT,
    pridobljeno_ob         TIMESTAMPTZ,
    posodobljeno_ob        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_gold_politiki_priimek ON gold.politiki (priimek, ime);
CREATE INDEX IF NOT EXISTS ix_gold_politiki_ps ON gold.politiki (poslanska_skupina);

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
    COALESCE(o.je_poslanec, p.id_osebe IS NOT NULL),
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
    ime                    = EXCLUDED.ime,
    priimek                = EXCLUDED.priimek,
    akademski_naziv        = EXCLUDED.akademski_naziv,
    polno_ime              = EXCLUDED.polno_ime,
    spol                   = EXCLUDED.spol,
    je_poslanec            = EXCLUDED.je_poslanec,
    mandat_id              = EXCLUDED.mandat_id,
    poslanska_skupina      = EXCLUDED.poslanska_skupina,
    delovna_telesa         = EXCLUDED.delovna_telesa,
    mednarodna_dejavnost   = EXCLUDED.mednarodna_dejavnost,
    datum_nastopa_funkcije = EXCLUDED.datum_nastopa_funkcije,
    volilna_enota          = EXCLUDED.volilna_enota,
    okraj_stevilka         = EXCLUDED.okraj_stevilka,
    okraj_naziv            = EXCLUDED.okraj_naziv,
    poslanska_pisarna      = EXCLUDED.poslanska_pisarna,
    url_slike              = EXCLUDED.url_slike,
    profil_url             = EXCLUDED.profil_url,
    www_naslov             = EXCLUDED.www_naslov,
    osebna_izkaznica       = EXCLUDED.osebna_izkaznica,
    dosedanje_delo         = EXCLUDED.dosedanje_delo,
    konjicki_zanimivosti   = EXCLUDED.konjicki_zanimivosti,
    vir_poslanci           = EXCLUDED.vir_poslanci,
    silver_osebe_id        = EXCLUDED.silver_osebe_id,
    bronze_poslanci_id     = EXCLUDED.bronze_poslanci_id,
    sha256                 = EXCLUDED.sha256,
    pridobljeno_ob         = EXCLUDED.pridobljeno_ob,
    posodobljeno_ob        = now();

DO $$
DECLARE
    n_gold     BIGINT;
    n_distinct BIGINT;
    n_source   BIGINT;
BEGIN
    SELECT count(*), count(DISTINCT oseba_sifra) INTO n_gold, n_distinct FROM gold.politiki;
    IF n_gold <> n_distinct THEN
        RAISE EXCEPTION 'Podvojene osebe v gold.politiki: % vrstic, % unikatnih', n_gold, n_distinct;
    END IF;

    SELECT count(*) INTO n_source FROM (
        SELECT oseba_sifra FROM silver.dz_osebe WHERE oseba_sifra IS NOT NULL
        UNION
        SELECT id_osebe    FROM silver.drzavni_zbor_poslanci WHERE id_osebe IS NOT NULL
    ) s;
    IF n_source > n_gold THEN
        RAISE EXCEPTION 'Manjkajo osebe: v silverju % unikatnih, v goldu %', n_source, n_gold;
    END IF;
END $$;

COMMIT;