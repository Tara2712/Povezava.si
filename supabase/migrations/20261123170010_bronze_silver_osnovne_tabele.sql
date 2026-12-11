BEGIN;

CREATE SCHEMA IF NOT EXISTS bronze;
CREATE SCHEMA IF NOT EXISTS silver;

CREATE TABLE IF NOT EXISTS bronze.opsi (
    "Matična številka"           BIGINT PRIMARY KEY,
    "Popolno ime"                TEXT,
    "HSEID"                      BIGINT,
    "Pravnoorganizacijska oblika" TEXT,
    "Registrski organ"           TEXT,
    "Ulica"                      TEXT,
    "Hišna št"                   TEXT,
    "Hišna št  dodatek"          TEXT,
    "Naselje"                    TEXT,
    "Poštna št"                  TEXT,
    "Pošta"                      TEXT,
    "Država"                     TEXT
);

CREATE TABLE IF NOT EXISTS bronze.podjetja_ajpes (
    "Matična številka podjetja" BIGINT PRIMARY KEY,
    "Status zajema"             TEXT,
    "Telefon"                   TEXT,
    "Email"                     TEXT,
    "Datum vpisa"               TEXT,
    "Status aktivnosti"         TEXT,
    "Velikost"                  TEXT,
    "Glavna dejavnost"          TEXT,
    "Ustanovitelji"             TEXT,
    "Zastopniki"                TEXT
);

ALTER TABLE bronze.opsi ENABLE ROW LEVEL SECURITY;
ALTER TABLE bronze.podjetja_ajpes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS silver.dz_osebe (
    id                   BIGSERIAL PRIMARY KEY,
    vir_id               INTEGER     NOT NULL,
    vir_key              TEXT        NOT NULL,
    oseba_sifra          TEXT        NOT NULL,
    ime                  TEXT,
    priimek              TEXT,
    akademski_naziv      TEXT,
    spol                 TEXT,
    je_poslanec          BOOLEAN,
    www_naslov           TEXT,
    osebna_izkaznica     JSONB,
    dosedanje_delo       JSONB,
    konjicki_zanimivosti JSONB,
    poslanski_mandat     JSONB,
    podatki              JSONB       NOT NULL,
    sha256               TEXT        NOT NULL,
    pridobljeno_ob       TIMESTAMPTZ NOT NULL,
    CONSTRAINT dz_osebe_vir_id_oseba_sifra_key UNIQUE (vir_id, oseba_sifra)
);

CREATE INDEX IF NOT EXISTS ix_dz_osebe_priimek ON silver.dz_osebe (priimek, ime);

COMMIT;
