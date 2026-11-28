import { NextResponse } from "next/server";
import {
  audit,
  canManageUsers,
  checkCsrf,
  getSession,
  hashPassword,
} from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { updateUserSchema } from "@/lib/admin-schemas";

async function lastOwnerGuard(
  db: ReturnType<typeof getSupabaseAdmin>,
  targetId: string,
  patch: { role?: string; is_active?: boolean },
  sessionId: string,
): Promise<string | null> {
  // Owner cannot delete/demote/deactivate themselves if they are the last active owner.
  if (!db) return "Supabase не настроен";
  const { data } = await db.from("admin_users").select("id").eq("role", "owner").eq("is_active", true);
  const owners = ((data ?? []) as { id: string }[]).map((r) => r.id);
  const targetsSelf = targetId === sessionId;
  const removesOwner =
    patch.role !== undefined && patch.role !== "owner" ? true : patch.is_active === false;
  if (targetsSelf && removesOwner && owners.length <= 1 && owners.includes(sessionId)) {
    return "Нельзя снять права с последнего активного owner";
  }
  return null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !canManageUsers(session.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }
  if (!(await checkCsrf(req))) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ошибка валидации", issues: parsed.error.flatten() }, { status: 400 });
  }
  const { role, is_active, password, avatar_url } = parsed.data;

  const guard = await lastOwnerGuard(db, id, { role, is_active }, session.id);
  if (guard) return NextResponse.json({ error: guard }, { status: 409 });

  const patch: Record<string, unknown> = {};
  if (role) patch.role = role;
  if (is_active !== undefined) patch.is_active = is_active;
  if (password) patch.password_hash = await hashPassword(password);
  if (avatar_url !== undefined) patch.avatar_url = avatar_url;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Нечего обновлять" }, { status: 400 });
  }

  const { data, error } = await db
    .from("admin_users")
    .update(patch)
    .eq("id", id)
    .select("id,login,role,is_active,avatar_url")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(session, "user.update", "admin_user", id, { role, is_active, password_reset: Boolean(password), avatar: avatar_url !== undefined });
  return NextResponse.json({ ok: true, user: data });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !canManageUsers(session.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }
  if (!(await checkCsrf(req))) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });
  const { id } = await params;

  if (id === session.id) {
    return NextResponse.json({ error: "Нельзя удалить самого себя" }, { status: 409 });
  }
  const { data: target } = await db.from("admin_users").select("id,role,is_active").eq("id", id).maybeSingle();
  const t = target as { id: string; role: string; is_active: boolean } | null;
  if (!t) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  if (t.role === "owner" && t.is_active) {
    const { data } = await db.from("admin_users").select("id").eq("role", "owner").eq("is_active", true);
    if (((data ?? []) as { id: string }[]).length <= 1) {
      return NextResponse.json({ error: "Нельзя удалить последнего активного owner" }, { status: 409 });
    }
  }

  const { error } = await db.from("admin_users").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(session, "user.delete", "admin_user", id, {});
  return NextResponse.json({ ok: true });
}
