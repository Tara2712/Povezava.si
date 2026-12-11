BEGIN;

CREATE TABLE IF NOT EXISTS gold.omrezja_razlicice (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    omrezje_id   UUID        NOT NULL REFERENCES gold.omrezja (id) ON DELETE CASCADE,
    naslov       TEXT        NOT NULL,
    zapiski      TEXT        NOT NULL DEFAULT '',
    vozlisca     JSONB       NOT NULL DEFAULT '[]'::jsonb,
    povezave     JSONB       NOT NULL DEFAULT '[]'::jsonb,
    opombe       JSONB       NOT NULL DEFAULT '[]'::jsonb,
    shranjeno_ob TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_gold_omrezja_razlicice_omrezje
    ON gold.omrezja_razlicice (omrezje_id, shranjeno_ob DESC);

CREATE OR REPLACE FUNCTION gold.omrezja_posodobljeno()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF (NEW.naslov, NEW.zapiski, NEW.vozlisca, NEW.povezave, NEW.opombe)
        IS DISTINCT FROM
       (OLD.naslov, OLD.zapiski, OLD.vozlisca, OLD.povezave, OLD.opombe) THEN
        NEW.posodobljeno_ob := now();
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS omrezja_posodobljeno ON gold.omrezja;
CREATE TRIGGER omrezja_posodobljeno
    BEFORE UPDATE ON gold.omrezja
    FOR EACH ROW EXECUTE FUNCTION gold.omrezja_posodobljeno();

CREATE OR REPLACE FUNCTION gold.omrezja_shrani_razlicico()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE'
       AND (NEW.naslov, NEW.zapiski, NEW.vozlisca, NEW.povezave, NEW.opombe)
           IS NOT DISTINCT FROM
           (OLD.naslov, OLD.zapiski, OLD.vozlisca, OLD.povezave, OLD.opombe) THEN
        RETURN NULL;
    END IF;

    INSERT INTO gold.omrezja_razlicice (omrezje_id, naslov, zapiski, vozlisca, povezave, opombe)
    VALUES (NEW.id, NEW.naslov, NEW.zapiski, NEW.vozlisca, NEW.povezave, NEW.opombe);

    DELETE FROM gold.omrezja_razlicice
    WHERE omrezje_id = NEW.id
      AND id NOT IN (
          SELECT id FROM gold.omrezja_razlicice
          WHERE omrezje_id = NEW.id
          ORDER BY shranjeno_ob DESC, id DESC
          LIMIT 30
      );

    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION gold.omrezja_shrani_razlicico() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS omrezja_shrani_razlicico ON gold.omrezja;
CREATE TRIGGER omrezja_shrani_razlicico
    AFTER INSERT OR UPDATE ON gold.omrezja
    FOR EACH ROW EXECUTE FUNCTION gold.omrezja_shrani_razlicico();

INSERT INTO gold.omrezja_razlicice (omrezje_id, naslov, zapiski, vozlisca, povezave, opombe, shranjeno_ob)
SELECT o.id, o.naslov, o.zapiski, o.vozlisca, o.povezave, o.opombe, o.posodobljeno_ob
FROM gold.omrezja o
WHERE NOT EXISTS (SELECT 1 FROM gold.omrezja_razlicice r WHERE r.omrezje_id = o.id);

ALTER TABLE gold.omrezja_razlicice ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Avtor bere razlicice svojega omrezja" ON gold.omrezja_razlicice;
CREATE POLICY "Avtor bere razlicice svojega omrezja"
    ON gold.omrezja_razlicice FOR SELECT TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM gold.omrezja o
            WHERE o.id = omrezje_id
              AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
              AND o.avtor_id = (SELECT auth.jwt() ->> 'sub')
        )
    );

GRANT SELECT ON gold.omrezja_razlicice TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
