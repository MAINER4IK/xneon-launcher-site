import { NextResponse } from "next/server";
import { canViewArticles, getSession } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const session = await getSession();
  if (!session || !canViewArticles(session.role)) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }
  const db = getSupabaseAdmin();
  if (!db) {
    return NextResponse.json({
      counts: { published: 0, drafts: 0, total: 0 },
      recent: [],
      unconfigured: true,
    });
  }
  const [published, drafts, total, recent] = await Promise.all([
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "draft"),
    db.from("articles").select("id", { count: "exact", head: true }),
    db.from("audit_log").select("id,actor_login,action,target_type,target_id,created_at").order("created_at", { ascending: false }).limit(10),
  ]);
  return NextResponse.json({
    counts: {
      published: published.count ?? 0,
      drafts: drafts.count ?? 0,
      total: total.count ?? 0,
    },
    recent: recent.data ?? [],
  });
}
