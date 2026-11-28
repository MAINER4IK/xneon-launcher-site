-- Author avatar for news bylines: admin_users.avatar_url
-- Apply with: supabase db push

alter table public.admin_users
  add column if not exists avatar_url text not null default '';
