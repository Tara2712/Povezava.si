CREATE SCHEMA IF NOT EXISTS bronze;

CREATE TABLE IF NOT EXISTS bronze.zajemi (
    id         BIGSERIAL   PRIMARY KEY,
    vir        TEXT        NOT NULL,   
    kljuc      TEXT        NOT NULL,   
    podatki    JSONB       NOT NULL,   
    sha256     TEXT        NOT NULL,   
    zajeto_ob  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_zajemi_vir_kljuc_cas
    ON bronze.zajemi (vir, kljuc, zajeto_ob DESC, id DESC);

CREATE TABLE IF NOT EXISTS bronze.preverjanja (
    vir            TEXT        NOT NULL,
    kljuc          TEXT        NOT NULL,
    preverjeno_ob  TIMESTAMPTZ NOT NULL,
    status         TEXT        NOT NULL,
    PRIMARY KEY (vir, kljuc)
);

INSERT INTO bronze.zajemi (vir, kljuc, podatki, sha256)
SELECT
    'ajpes',
    s.maticna::text,
    jsonb_build_object(
        'status_zajema',     s.status,
        'telefon',           NULLIF(s.telefon, ''),
        'email',             NULLIF(s.email, ''),
        'datum_vpisa',       NULLIF(s.datum_vpisa, ''),
        'status_aktivnosti', NULLIF(s.status_aktivnosti, ''),
        'velikost',          NULLIF(s.velikost, ''),
        'glavna_dejavnost',  NULLIF(s.glavna_dejavnost, ''),
        'ustanovitelji',     NULLIF(s.ustanovitelji, ''),
        'zastopniki',        NULLIF(s.zastopniki, '')
    ),
    encode(sha256(convert_to(concat_ws(chr(31),
        s.status,
        coalesce(s.telefon, ''), coalesce(s.email, ''), coalesce(s.datum_vpisa, ''),
        coalesce(s.status_aktivnosti, ''), coalesce(s.velikost, ''),
        coalesce(s.glavna_dejavnost, ''), coalesce(s.ustanovitelji, ''),
        coalesce(s.zastopniki, '')
    ), 'UTF8')), 'hex')
FROM (
    SELECT DISTINCT ON ("Matična številka podjetja")
        "Matična številka podjetja" AS maticna,
        "Status zajema"             AS status,
        "Telefon"                   AS telefon,
        "Email"                     AS email,
        "Datum vpisa"               AS datum_vpisa,
        "Status aktivnosti"         AS status_aktivnosti,
        "Velikost"                  AS velikost,
        "Glavna dejavnost"          AS glavna_dejavnost,
        "Ustanovitelji"             AS ustanovitelji,
        "Zastopniki"                AS zastopniki
    FROM bronze.podjetja_ajpes
    WHERE "Status zajema" IN ('ok', 'ni_najdeno')
    ORDER BY "Matična številka podjetja", ("Status zajema" = 'ok') DESC
) s
WHERE NOT EXISTS (SELECT 1 FROM bronze.zajemi WHERE vir = 'ajpes');

INSERT INTO bronze.preverjanja (vir, kljuc, preverjeno_ob, status)
SELECT 'ajpes', kljuc, TIMESTAMPTZ '2000-01-01', podatki ->> 'status_zajema'
FROM bronze.zajemi
WHERE vir = 'ajpes'
ON CONFLICT (vir, kljuc) DO NOTHING;

