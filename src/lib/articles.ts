import { getSupabaseAdmin, getSupabaseAnon, publicStorageUrl } from "./supabase";
import { FALLBACK_ARTICLES, FALLBACK_CATEGORIES } from "./seed-articles";

export type ArticleStatus = "draft" | "published";

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  excerpt: string;
  cover_image_url: string;
  cover_preview_url: string;
  content: string;
  status: ArticleStatus;
  author_id: string | null;
  author_login?: string | null;
  author_avatar_url?: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PagedArticles {
  items: Article[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://launcher.xneon.org";

function resolveCover(url: string): string {
  if (!url) return url;
  if (/^(https?:|data:|blob:)/.test(url)) return url;
  return publicStorageUrl(url);
}

/**
 * Снятие markdown-разметки для плоских строк (excerpt/subtitle):
 * списки, карточки и OG-description рендерят их как обычный текст.
 */
export function stripMarkdownLite(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<a?:\w+:\d+>/g, "")
    .replace(/<@!?&?\d+>/g, "")
    .replace(/\*\*|__|~~|`/g, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/[*_]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(row: Record<string, unknown>): Article {
  const r = row as Record<string, string | null>;
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title ?? ""),
    subtitle: stripMarkdownLite(String(r.subtitle ?? "")),
    category: String(r.category ?? "Обновление"),
    excerpt: stripMarkdownLite(String(r.excerpt ?? "")),
    cover_image_url: resolveCover(String(r.cover_image_url ?? "")),
    cover_preview_url: resolveCover(String(r.cover_preview_url ?? r.cover_image_url ?? "")),
    content: String(r.content ?? ""),
    status: (r.status as ArticleStatus) ?? "draft",
    author_id: (r.author_id as string | null) ?? null,
    author_login:
      (r.author_login as string | null) ??
      ((r.admin_users as unknown as { login?: string } | null)?.login ?? null),
    author_avatar_url:
      (r.author_avatar_url as string | null) ??
      ((r.admin_users as unknown as { avatar_url?: string } | null)?.avatar_url ?? null),
    published_at: (r.published_at as string | null) ?? null,
    created_at: String(r.created_at ?? new Date().toISOString()),
    updated_at: String(r.updated_at ?? new Date().toISOString()),
  };
}

function fallbackFiltered(opts: {
  category?: string;
  search?: string;
  page: number;
  perPage: number;
  includeDrafts?: boolean;
  skip?: number;
  order?: "new" | "old";
}): PagedArticles {
  let items = [...FALLBACK_ARTICLES];
  if (!opts.includeDrafts) items = items.filter((a) => a.status === "published");
  if (opts.category) items = items.filter((a) => a.category === opts.category);
  if (opts.search) {
    const q = opts.search.toLowerCase();
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.slug.includes(q),
    );
  }
  items.sort((a, b) => {
    const cmp = (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at);
    return opts.order === "old" ? -cmp : cmp;
  });
  const total = items.length;
  const skip = Math.max(0, opts.skip ?? 0);
  const rest = items.slice(skip);
  const totalPages = Math.max(1, Math.ceil(rest.length / opts.perPage));
  const page = Math.min(Math.max(1, opts.page), totalPages);
  return { items: rest.slice((page - 1) * opts.perPage, page * opts.perPage), total, page, perPage: opts.perPage, totalPages };
}

export async function listPublishedArticles(opts: {
  category?: string;
  search?: string;
  page?: number;
  perPage?: number;
  /** Пропустить первые N записей (bento-hero уже их показал). */
  skip?: number;
  order?: "new" | "old";
}): Promise<PagedArticles> {
  const page = Math.max(1, opts.page ?? 1);
  const perPage = Math.min(50, Math.max(1, opts.perPage ?? 9));
  const skip = Math.max(0, opts.skip ?? 0);
  const asc = opts.order === "old";
  const db = getSupabaseAdmin() ?? getSupabaseAnon();
  if (!db) return fallbackFiltered({ ...opts, page, perPage, skip, order: opts.order });

  try {
    const from = skip + (page - 1) * perPage;
    const to = from + perPage - 1;
    let query = db
      .from("articles")
      .select("*, admin_users!articles_author_id_fkey(login,avatar_url)", { count: "exact" })
      .eq("status", "published")
      .order("published_at", { ascending: asc, nullsFirst: false })
      .order("created_at", { ascending: asc });
    if (opts.category) query = query.eq("category", opts.category);
    if (opts.search) query = query.or(`title.ilike.%${opts.search}%,excerpt.ilike.%${opts.search}%`);
    query = query.range(from, to);
    const { data, error, count } = await query;
    if (error) throw error;
    const rows = (data ?? []).map((row) => {
      const r = row as Record<string, unknown> & { admin_users?: { login?: string; avatar_url?: string } | null };
      return normalize({
        ...r,
        author_login: (r.author_display as string) || r.admin_users?.login || null,
        author_avatar_url: (r.author_display_avatar as string) || r.admin_users?.avatar_url || null,
      });
    });
    const total = count ?? rows.length;
    return { items: rows, total, page, perPage, totalPages: Math.max(1, Math.ceil(Math.max(0, total - skip) / perPage)) };
  } catch {
    return fallbackFiltered({ ...opts, page, perPage, skip, order: opts.order });
  }
}

export async function getPublishedArticleBySlug(slug: string): Promise<Article | null> {
  const fallback = FALLBACK_ARTICLES.find((a) => a.slug === slug && a.status === "published") ?? null;
  const db = getSupabaseAdmin() ?? getSupabaseAnon();
  if (!db) return fallback;
  try {
    const { data, error } = await db
      .from("articles")
      .select("*, admin_users!articles_author_id_fkey(login,avatar_url)")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw error;
    // Supabase подключён: отсутствие записи = удалена/не существует, не фолбэк.
    if (!data) return null;
    const r = data as Record<string, unknown> & { admin_users?: { login?: string; avatar_url?: string } | null };
    return normalize({
      ...r,
      author_login: (r.author_display as string) || r.admin_users?.login || null,
      author_avatar_url: (r.author_display_avatar as string) || r.admin_users?.avatar_url || null,
    });
  } catch {
    return fallback;
  }
}

export async function listPublishedSlugs(): Promise<string[]> {
  const db = getSupabaseAdmin() ?? getSupabaseAnon();
  if (!db) return FALLBACK_ARTICLES.map((a) => a.slug);
  try {
    const { data, error } = await db.from("articles").select("slug").eq("status", "published");
    if (error) throw error;
    return ((data ?? []) as { slug: string }[]).map((r) => r.slug);
  } catch {
    return FALLBACK_ARTICLES.map((a) => a.slug);
  }
}

export async function listCategories(): Promise<string[]> {
  const db = getSupabaseAdmin() ?? getSupabaseAnon();
  if (!db) return FALLBACK_CATEGORIES;
  try {
    const { data, error } = await db.from("articles").select("category").eq("status", "published");
    if (error) throw error;
    const set = new Map<string, number>();
    for (const r of (data ?? []) as { category: string }[]) set.set(r.category, (set.get(r.category) ?? 0) + 1);
    if (set.size === 0) return FALLBACK_CATEGORIES;
    return [...set.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  } catch {
    return FALLBACK_CATEGORIES;
  }
}

/** Entry in Mojang launchercontent.news.json schema. */
export function toNewsJsonEntry(a: Article) {
  const date = (a.published_at ?? a.created_at).slice(0, 10);
  const full = a.cover_image_url || a.cover_preview_url;
  const preview = a.cover_preview_url || a.cover_image_url;
  return {
    title: a.title,
    category: a.category,
    date,
    text: a.excerpt,
    playPageImage: { url: preview, title: a.title },
    newsPageImage: { url: full, title: a.title, dimensions: { width: 0, height: 0 } },
    readMoreLink: `${SITE_URL}/articles/${a.slug}`,
    newsType: ["News page"],
    id: a.id,
  };
}

export function formatRuDate(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return iso.slice(0, 10);
  }
}

/** Transliteration for slug autogeneration (client + server share it). */
export function slugify(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i",
    й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
    у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
    э: "e", ю: "yu", я: "ya",
  };
  return input
    .toLowerCase()
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
