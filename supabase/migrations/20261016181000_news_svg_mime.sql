-- Seed covers are generated as SVG placeholders, so allow them in the public news-images bucket.
-- SVG is rendered only via <img>, never inlined, so it cannot execute scripts on the site.
update storage.buckets
set allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
where id = 'news-images';
