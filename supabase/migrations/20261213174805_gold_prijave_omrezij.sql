BEGIN;

CREATE TABLE IF NOT EXISTS gold.prijave_omrezij (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    omrezje_id     UUID        NOT NULL REFERENCES gold.omrezja (id) ON DELETE CASCADE,
    prijavitelj_id TEXT        NOT NULL DEFAULT (auth.jwt() ->> 'sub'),
    razlog         TEXT        NOT NULL,
    ustvarjeno_ob  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT prijave_prijavitelj_neprazen CHECK (prijavitelj_id <> ''),
    CONSTRAINT prijave_razlog_check CHECK (char_length(btrim(razlog)) BETWEEN 1 AND 500),
    CONSTRAINT prijave_enkrat UNIQUE (omrezje_id, prijavitelj_id)
);

ALTER TABLE gold.prijave_omrezij ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Prijava javnega tujega omrezja" ON gold.prijave_omrezij;
CREATE POLICY "Prijava javnega tujega omrezja"
    ON gold.prijave_omrezij
    FOR INSERT
    TO authenticated
    WITH CHECK (
        prijavitelj_id = (auth.jwt() ->> 'sub')
        AND EXISTS (
            SELECT 1 FROM gold.omrezja o
            WHERE o.id = omrezje_id
              AND o.javno
              AND o.avtor_id <> (auth.jwt() ->> 'sub')
        )
    );

REVOKE ALL ON gold.prijave_omrezij FROM anon, authenticated;
GRANT INSERT (omrezje_id, razlog) ON gold.prijave_omrezij TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';