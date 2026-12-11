BEGIN;

CREATE SCHEMA IF NOT EXISTS gold;

CREATE TABLE IF NOT EXISTS gold.omrezja (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    avtor_id        TEXT        NOT NULL DEFAULT (auth.jwt() ->> 'sub'),
    avtor_ime       TEXT                 DEFAULT (auth.jwt() ->> 'name'),
    naslov          TEXT        NOT NULL DEFAULT 'Novo omrežje',
    javno           BOOLEAN     NOT NULL DEFAULT false,
    zapiski         TEXT        NOT NULL DEFAULT '',
    vozlisca        JSONB       NOT NULL DEFAULT '[]'::jsonb,
    povezave        JSONB       NOT NULL DEFAULT '[]'::jsonb,
    opombe          JSONB       NOT NULL DEFAULT '[]'::jsonb,
    ustvarjeno_ob   TIMESTAMPTZ NOT NULL DEFAULT now(),
    posodobljeno_ob TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT omrezja_avtor_neprazen CHECK (avtor_id <> ''),
    CONSTRAINT omrezja_naslov_check   CHECK (char_length(btrim(naslov)) BETWEEN 1 AND 120),
    CONSTRAINT omrezja_zapiski_check  CHECK (char_length(zapiski) <= 20000),
    CONSTRAINT omrezja_vozlisca_check CHECK (jsonb_typeof(vozlisca) = 'array'),
    CONSTRAINT omrezja_povezave_check CHECK (jsonb_typeof(povezave) = 'array'),
    CONSTRAINT omrezja_opombe_check   CHECK (jsonb_typeof(opombe) = 'array')
);

CREATE INDEX IF NOT EXISTS idx_omrezja_avtor
    ON gold.omrezja (avtor_id, posodobljeno_ob DESC);

ALTER TABLE gold.omrezja ENABLE ROW LEVEL SECURITY;

COMMIT;
