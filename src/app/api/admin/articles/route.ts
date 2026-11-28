import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  audit,
  canCreateOrEdit,
  canViewArticles,
  checkCsrf,
  getSession,
} from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { articleSchema } from "@/lib/admin-schemas";

function unauthorized() {
  return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !canViewArticles(session.role)) return unauthorized();
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const category = url.searchParams.get("category");
  const q = url.searchParams.get("q");
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit") ?? "100")));

  let query = db
    .from("articles")
    .select("id,slug,title,subtitle,category,excerpt,cover_image_url,cover_preview_url,content,status,author_id,published_at,created_at,updated_at,admin_users!articles_author_id_fkey(login)")
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (status === "draft" || status === "published") query = query.eq("status", status);
  if (category) query = query.eq("category", category);
  if (q) query = query.or(`title.ilike.%${q}%,slug.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canCreateOrEdit(session.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }
  if (!(await checkCsrf(req))) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const parsed = articleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ошибка валидации", issues: parsed.error.flatten() }, { status: 400 });
  }
  const v = parsed.data;

  const { data, error } = await db
    .from("articles")
    .insert({
      slug: v.slug,
      title: v.title,
      subtitle: v.subtitle ?? "",
      category: v.category,
      excerpt: v.excerpt ?? "",
      cover_image_url: v.cover_image_url ?? "",
      cover_preview_url: v.cover_preview_url ?? v.cover_image_url ?? "",
      content: v.content ?? "",
      status: v.status,
      author_id: session.id,
      published_at:
        v.published_at ?? (v.status === "published" ? new Date().toISOString() : null),
    })
    .select("id,slug")
    .single();

  if (error) {
    const msg = /duplicate|unique/i.test(error.message) ? "Статья с таким slug уже существует" : error.message;
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  await audit(session, "article.create", "article", (data as { id: string }).id, { slug: v.slug });
  revalidatePath("/articles");
  revalidatePath("/news.json");
  return NextResponse.json({ ok: true, article: data }, { status: 201 });
}
