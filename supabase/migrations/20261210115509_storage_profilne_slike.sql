BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'profilne-slike',
    'profilne-slike',
    true,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Profilne slike: branje" ON storage.objects;
CREATE POLICY "Profilne slike: branje"
    ON storage.objects FOR SELECT TO anon, authenticated
    USING (bucket_id = 'profilne-slike');

DROP POLICY IF EXISTS "Profilne slike: nalaganje svoje" ON storage.objects;
CREATE POLICY "Profilne slike: nalaganje svoje"
    ON storage.objects FOR INSERT TO anon, authenticated
    WITH CHECK (
        bucket_id = 'profilne-slike'
        AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND (storage.foldername(name))[1] = (SELECT auth.jwt() ->> 'sub')
    );

DROP POLICY IF EXISTS "Profilne slike: posodabljanje svoje" ON storage.objects;
CREATE POLICY "Profilne slike: posodabljanje svoje"
    ON storage.objects FOR UPDATE TO anon, authenticated
    USING (
        bucket_id = 'profilne-slike'
        AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND (storage.foldername(name))[1] = (SELECT auth.jwt() ->> 'sub')
    )
    WITH CHECK (
        bucket_id = 'profilne-slike'
        AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND (storage.foldername(name))[1] = (SELECT auth.jwt() ->> 'sub')
    );

DROP POLICY IF EXISTS "Profilne slike: brisanje svoje" ON storage.objects;
CREATE POLICY "Profilne slike: brisanje svoje"
    ON storage.objects FOR DELETE TO anon, authenticated
    USING (
        bucket_id = 'profilne-slike'
        AND (SELECT auth.jwt() ->> 'sub') IS NOT NULL
        AND (storage.foldername(name))[1] = (SELECT auth.jwt() ->> 'sub')
    );

COMMIT;
