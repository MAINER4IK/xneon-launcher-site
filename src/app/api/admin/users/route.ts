import { NextResponse } from "next/server";
import {
  audit,
  canManageUsers,
  checkCsrf,
  getSession,
  hashPassword,
} from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createUserSchema } from "@/lib/admin-schemas";

export async function GET() {
  const session = await getSession();
  if (!session || !canManageUsers(session.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });
  const { data, error } = await db
    .from("admin_users")
    .select("id,login,role,is_active,created_at,avatar_url")
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canManageUsers(session.role)) {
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
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ошибка валидации", issues: parsed.error.flatten() }, { status: 400 });
  }
  const { login, password, role } = parsed.data;

  const password_hash = await hashPassword(password);
  const { data, error } = await db
    .from("admin_users")
    .insert({ login: login.trim(), password_hash, role, is_active: true, created_by: session.id })
    .select("id,login,role,is_active,created_at,avatar_url")
    .single();
  if (error) {
    const msg = /duplicate|unique/i.test(error.message) ? "Такой логин уже занят" : error.message;
    return NextResponse.json({ error: msg }, { status: 409 });
  }
  await audit(session, "user.create", "admin_user", (data as { id: string }).id, { login, role });
  return NextResponse.json({ ok: true, user: data }, { status: 201 });
}
