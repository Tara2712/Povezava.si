CREATE SCHEMA IF NOT EXISTS gold;

CREATE TABLE IF NOT EXISTS gold.uporabniska_podjetja (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    uporabnik_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    naziv TEXT NOT NULL,

    maticna_stevilka TEXT,
    davcna_stevilka TEXT,

    dejavnost TEXT,
    opis TEXT,

    naslov TEXT,
    posta TEXT,
    kraj TEXT,
    drzava TEXT DEFAULT 'Slovenija',

    spletna_stran TEXT,
    logo_url TEXT,

    email TEXT,
    telefon TEXT,

    vir_url TEXT,

    ustvarjeno_ob TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    posodobljeno_ob TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uporabniska_podjetja_uporabnik
    ON gold.uporabniska_podjetja(uporabnik_id);

CREATE INDEX IF NOT EXISTS idx_uporabniska_podjetja_naziv
    ON gold.uporabniska_podjetja(naziv);

CREATE INDEX IF NOT EXISTS idx_uporabniska_podjetja_maticna
    ON gold.uporabniska_podjetja(maticna_stevilka);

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

CREATE TRIGGER trg_uporabniska_podjetja_posodobljeno
BEFORE UPDATE ON gold.uporabniska_podjetja
FOR EACH ROW
EXECUTE FUNCTION gold.posodobi_posodobljeno_ob();


ALTER TABLE gold.uporabniska_podjetja
    ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Prijavljeni uporabniki lahko vidijo podjetja"
ON gold.uporabniska_podjetja
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Uporabnik lahko doda svoja podjetja"
ON gold.uporabniska_podjetja
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = uporabnik_id);

CREATE POLICY "Uporabnik lahko ureja svoja podjetja"
ON gold.uporabniska_podjetja
FOR UPDATE
TO authenticated
USING (auth.uid() = uporabnik_id)
WITH CHECK (auth.uid() = uporabnik_id);

CREATE POLICY "Uporabnik lahko izbriše svoja podjetja"
ON gold.uporabniska_podjetja
FOR DELETE
TO authenticated
USING (auth.uid() = uporabnik_id);

GRANT USAGE ON SCHEMA gold TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON gold.uporabniska_podjetja
TO authenticated;

GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA gold
TO authenticated;