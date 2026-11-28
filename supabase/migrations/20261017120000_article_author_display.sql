-- Display author fields for imported Discord news.
-- Discord authors are not admin_users (login charset limited to [A-Za-z0-9_.-]),
-- so the public byline stores its own name/avatar with fallback to admin_users.

alter table public.articles
  add column if not exists author_display text not null default '',
  add column if not exists author_display_avatar text not null default '';
