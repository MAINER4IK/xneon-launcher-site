-- Xneon news section: roles, articles, login attempts, audit log, storage bucket
-- Apply with: supabase db push

-- 1. Enums
do $$ begin
  create type admin_role as enum ('owner', 'editor', 'moderator');
exception when duplicate_object then null; end $$;

do $$ begin
  create type article_status as enum ('draft', 'published');
exception when duplicate_object then null; end $$;

-- 2. Tables
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  login text not null unique check (login ~ '^[A-Za-z0-9_.-]{3,64}$'),
  password_hash text not null,
  role admin_role not null default 'editor',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.admin_users(id) on delete set null
);
create index if not exists admin_users_login_idx on public.admin_users (login);
create index if not exists admin_users_role_idx on public.admin_users (role);

create table if not exists public.article_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,64}$'),
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  title text not null check (char_length(title) between 3 and 300),
  subtitle text not null default '',
  category text not null default 'Обновление',
  excerpt text not null default '' check (char_length(excerpt) <= 600),
  cover_image_url text not null default '',
  cover_preview_url text not null default '',
  content text not null default '' check (char_length(content) <= 200000),
  status article_status not null default 'draft',
  author_id uuid references public.admin_users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists articles_status_published_idx on public.articles (status, published_at desc);
create index if not exists articles_slug_idx on public.articles (slug);
create index if not exists articles_category_idx on public.articles (category);

create table if not exists public.login_attempts (
  id bigint generated always as identity primary key,
  login text not null,
  ip text not null default '',
  success boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_login_time_idx on public.login_attempts (login, created_at desc);
create index if not exists login_attempts_ip_time_idx on public.login_attempts (ip, created_at desc);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.admin_users(id) on delete set null,
  actor_login text not null default '',
  action text not null,
  target_type text not null default '',
  target_id text not null default '',
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_time_idx on public.audit_log (created_at desc);

-- updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists articles_touch_updated_at on public.articles;
create trigger articles_touch_updated_at
  before update on public.articles
  for each row execute function public.touch_updated_at();

-- default categories (idempotent)
insert into public.article_categories (slug, title) values
  ('updates', 'Обновления'),
  ('releases', 'Релизы'),
  ('guides', 'Руководства'),
  ('community', 'Сообщество'),
  ('snapshots', 'Снапшоты')
on conflict (slug) do nothing;

-- 3. RLS: deny everything by default, public read of published articles only
alter table public.admin_users enable row level security;
alter table public.articles enable row level security;
alter table public.article_categories enable row level security;
alter table public.login_attempts enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "public read published articles" on public.articles;
create policy "public read published articles"
  on public.articles for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "public read categories" on public.article_categories;
create policy "public read categories"
  on public.article_categories for select
  to anon, authenticated
  using (true);

-- No policies for admin_users / login_attempts / audit_log:
-- anon key cannot read or write them at all.
-- All admin access goes through server code with the service_role key.

-- 4. Storage: public bucket news-images (covers + in-article images + news.json previews)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news-images', 'news-images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

drop policy if exists "public read news-images" on storage.objects;
create policy "public read news-images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'news-images');

-- No insert/update/delete policies for anon: writes only via service_role from the server.
