CREATE SCHEMA IF NOT EXISTS gold;

CREATE TABLE IF NOT EXISTS gold.uporabniske_osebe (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    uporabnik_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    ime TEXT NOT NULL,
    priimek TEXT NOT NULL,
    tip TEXT NOT NULL,

    datum_rojstva DATE,
    poklic TEXT,
    organizacija TEXT,

    kraj TEXT,
    drzava TEXT,

    opis TEXT,
    vir_url TEXT,

    ustvarjeno_ob TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    posodobljeno_ob TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uporabniske_osebe_uporabnik
    ON gold.uporabniske_osebe(uporabnik_id);

CREATE INDEX IF NOT EXISTS idx_uporabniske_osebe_tip
    ON gold.uporabniske_osebe(tip);

CREATE INDEX IF NOT EXISTS idx_uporabniske_osebe_priimek
    ON gold.uporabniske_osebe(priimek);

CREATE OR REPLACE FUNCTION gold.posodobi_posodobljeno_ob()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.posodobljeno_ob = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_uporabniske_osebe_posodobljeno
BEFORE UPDATE ON gold.uporabniske_osebe
FOR EACH ROW
EXECUTE FUNCTION gold.posodobi_posodobljeno_ob();

ALTER TABLE gold.uporabniske_osebe
    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Prijavljeni uporabniki lahko vidijo osebe"
ON gold.uporabniske_osebe
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Uporabnik lahko doda svoje osebe"
ON gold.uporabniske_osebe
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = uporabnik_id);

CREATE POLICY "Uporabnik lahko ureja svoje osebe"
ON gold.uporabniske_osebe
FOR UPDATE
TO authenticated
USING (auth.uid() = uporabnik_id)
WITH CHECK (auth.uid() = uporabnik_id);

CREATE POLICY "Uporabnik lahko izbriše svoje osebe"
ON gold.uporabniske_osebe
FOR DELETE
TO authenticated
USING (auth.uid() = uporabnik_id);

GRANT USAGE ON SCHEMA gold TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON gold.uporabniske_osebe
TO authenticated;

GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA gold
TO authenticated;