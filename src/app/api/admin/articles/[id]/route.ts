import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  audit,
  canCreateOrEdit,
  canDelete,
  canViewArticles,
  checkCsrf,
  getSession,
} from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { articlePatchSchema } from "@/lib/admin-schemas";

function forbidden() {
  return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !canViewArticles(session.role)) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });
  const { id } = await params;
  const { data, error } = await db.from("articles").select("*").eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  return NextResponse.json({ article: data });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  // Spec matrix: moderator cannot edit at all, editor can (owner too).
  if (!canCreateOrEdit(session.role)) return forbidden();
  if (!(await checkCsrf(req))) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const parsed = articlePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ошибка валидации", issues: parsed.error.flatten() }, { status: 400 });
  }
  const v = parsed.data;

  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });

  const patch: Record<string, unknown> = { ...v };
  if (v.status === "published" && v.published_at === undefined) {
    const { data: current } = await db.from("articles").select("published_at").eq("id", id).maybeSingle();
    if (!(current as { published_at: string | null } | null)?.published_at) {
      patch.published_at = new Date().toISOString();
    }
  }
  if (v.status === "draft") patch.published_at = null;
  if (v.cover_image_url && !v.cover_preview_url) patch.cover_preview_url = v.cover_image_url;

  const { data, error } = await db.from("articles").update(patch).eq("id", id).select("id,slug,status").single();
  if (error) {
    const msg = /duplicate|unique/i.test(error.message) ? "Статья с таким slug уже существует" : error.message;
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  await audit(session, "article.update", "article", id, { slug: (data as { slug: string })?.slug, status: v.status });
  revalidatePath("/articles");
  revalidatePath(`/articles/${(data as { slug: string })?.slug ?? ""}`);
  revalidatePath("/news.json");
  return NextResponse.json({ ok: true, article: data });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  // Spec matrix: delete = owner + moderator (editor cannot delete).
  if (!session || !canDelete(session.role)) return forbidden();
  if (!(await checkCsrf(req))) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });
  const { id } = await params;
  const { data: current } = await db.from("articles").select("slug").eq("id", id).maybeSingle();
  const { error } = await db.from("articles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await audit(session, "article.delete", "article", id, { slug: (current as { slug: string } | null)?.slug });
  revalidatePath("/articles");
  const deletedSlug = (current as { slug: string } | null)?.slug;
  if (deletedSlug) revalidatePath(`/articles/${deletedSlug}`);
  revalidatePath("/news.json");
  return NextResponse.json({ ok: true });
}
