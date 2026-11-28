import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  CSRF_COOKIE,
  SESSION_COOKIE,
  audit,
  clientIp,
  isLoginBlocked,
  newCsrfToken,
  recordLoginAttempt,
  sessionCookieOptions,
  signSession,
  verifyPassword,
} from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { loginSchema } from "@/lib/admin-schemas";

const GENERIC_ERROR = "Неверный логин или пароль";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }
  const { login, password } = parsed.data as z.infer<typeof loginSchema>;
  const normalizedLogin = login.trim();
  const ip = clientIp(req);

  if (await isLoginBlocked(normalizedLogin, ip)) {
    return NextResponse.json(
      { error: "Слишком много попыток. Попробуйте позже." },
      { status: 429, headers: { "Retry-After": "900" } },
    );
  }

  const db = getSupabaseAdmin();
  if (!db) {
    await recordLoginAttempt(normalizedLogin, ip, false);
    return NextResponse.json(
      { error: "Сервер не настроен (нет Supabase). Обратитесь к администратору." },
      { status: 503 },
    );
  }

  const { data } = await db
    .from("admin_users")
    .select("id,login,password_hash,role,is_active")
    .eq("login", normalizedLogin)
    .maybeSingle();

  const row = data as { id: string; login: string; password_hash: string; role: "owner" | "editor" | "moderator"; is_active: boolean } | null;
  const ok = row && row.is_active && (await verifyPassword(password, row.password_hash));

  await recordLoginAttempt(normalizedLogin, ip, Boolean(ok));
  if (!ok) {
    // Identical message for wrong login and wrong password.
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  const token = await signSession({ id: row.id, login: row.login, role: row.role });
  const csrf = newCsrfToken();
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions());
  jar.set(CSRF_COOKIE, csrf, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  await audit({ id: row.id, login: row.login }, "login", "admin_user", row.id);
  return NextResponse.json({ ok: true, login: row.login, role: row.role, csrf });
}
