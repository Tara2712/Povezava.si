CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX IF NOT EXISTS ix_gold_podjetja_popolno_ime_trgm
    ON gold.podjetja USING gin (popolno_ime extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS ix_gold_politiki_polno_ime_trgm
    ON gold.politiki USING gin (polno_ime extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS ix_gold_politiki_priimek_trgm
    ON gold.politiki USING gin (priimek extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS ix_gold_podjetniki_polno_ime_trgm
    ON gold.podjetniki USING gin (polno_ime extensions.gin_trgm_ops);
