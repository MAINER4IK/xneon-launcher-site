import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "./supabase";

export type AdminRole = "owner" | "editor" | "moderator";

export interface AdminSession {
  id: string;
  login: string;
  role: AdminRole;
  exp: number;
}

export interface AdminUserRow {
  id: string;
  login: string;
  password_hash: string;
  role: AdminRole;
  is_active: boolean;
}

export const SESSION_COOKIE = "xneon_admin";
export const CSRF_COOKIE = "xneon_csrf";
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

function sessionSecret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET is not set (min 32 chars). See .env.example.");
  }
  return new TextEncoder().encode(s);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

export async function signSession(user: { id: string; login: string; role: AdminRole }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ login: user.login, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_TTL_SECONDS)
    .sign(sessionSecret());
}

export async function verifySessionToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    const role = payload.role as string;
    if (role !== "owner" && role !== "editor" && role !== "moderator") return null;
    if (typeof payload.sub !== "string" || typeof payload.login !== "string") return null;
    return { id: payload.sub, login: payload.login, role: role as AdminRole, exp: Number(payload.exp ?? 0) };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  // Revocation / deactivation check: user must still exist and be active.
  const db = getSupabaseAdmin();
  if (db) {
    try {
      const { data } = await db
        .from("admin_users")
        .select("id,is_active,role,login")
        .eq("id", session.id)
        .maybeSingle();
      if (!data || !(data as { is_active: boolean }).is_active) return null;
      const row = data as { login: string; role: AdminRole };
      if (row.role !== session.role || row.login !== session.login) {
        return { ...session, role: row.role, login: row.login };
      }
    } catch {
      // DB hiccup: fall back to the signed token itself.
    }
  }
  return session;
}

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

// ── Permissions (exactly per spec table) ──────────────────────────────

export function canViewArticles(role: AdminRole): boolean {
  return role === "owner" || role === "editor" || role === "moderator";
}
export function canCreateOrEdit(role: AdminRole): boolean {
  return role === "owner" || role === "editor";
}
export function canDelete(role: AdminRole): boolean {
  return role === "owner" || role === "moderator";
}
export function canUpload(role: AdminRole): boolean {
  return role === "owner" || role === "editor";
}
export function canManageUsers(role: AdminRole): boolean {
  return role === "owner";
}

// ── CSRF (double-submit cookie) ───────────────────────────────────────

export function newCsrfToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function checkCsrf(req: Request): Promise<boolean> {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const m = cookieHeader.match(/(?:^|;\s*)xneon_csrf=([^;]+)/);
  const cookieToken = m?.[1];
  const headerToken = req.headers.get("x-csrf-token");
  if (!cookieToken || !headerToken || cookieToken !== headerToken) return false;
  // Extra hardening: same-origin check when Origin is present.
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const reqUrl = new URL(req.url);
      const originUrl = new URL(origin);
      if (originUrl.host !== reqUrl.host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

// ── Rate limiting for login ───────────────────────────────────────────

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;

const memFails = new Map<string, number[]>(); // key -> timestamps

function memKey(kind: string, value: string): string {
  return `${kind}:${value}`;
}

function memRecord(key: string): number[] {
  const now = Date.now();
  const arr = (memFails.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  memFails.set(key, arr);
  return arr;
}

function memCount(key: string): number {
  const now = Date.now();
  const arr = (memFails.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  memFails.set(key, arr);
  return arr.length;
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function isLoginBlocked(login: string, ip: string): Promise<boolean> {
  const db = getSupabaseAdmin();
  if (db) {
    try {
      const since = new Date(Date.now() - WINDOW_MS).toISOString();
      const [byLogin, byIp] = await Promise.all([
        db.from("login_attempts").select("id", { count: "exact", head: true }).eq("login", login).eq("success", false).gte("created_at", since),
        db.from("login_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).eq("success", false).gte("created_at", since),
      ]);
      return (byLogin.count ?? 0) >= MAX_FAILS || (byIp.count ?? 0) >= MAX_FAILS;
    } catch {
      // fall through to memory limiter
    }
  }
  return memCount(memKey("login", login)) >= MAX_FAILS || memCount(memKey("ip", ip)) >= MAX_FAILS;
}

export async function recordLoginAttempt(login: string, ip: string, success: boolean): Promise<void> {
  const db = getSupabaseAdmin();
  if (db) {
    try {
      await db.from("login_attempts").insert({ login, ip, success });
      return;
    } catch {
      // fall through
    }
  }
  if (!success) {
    memRecord(memKey("login", login));
    memRecord(memKey("ip", ip));
  } else {
    memFails.delete(memKey("login", login));
    memFails.delete(memKey("ip", ip));
  }
}

// ── Audit log (best effort) ───────────────────────────────────────────

export async function audit(
  actor: { id: string; login: string } | null,
  action: string,
  targetType = "",
  targetId = "",
  meta: Record<string, unknown> = {},
): Promise<void> {
  const db = getSupabaseAdmin();
  if (!db) return;
  try {
    await db.from("audit_log").insert({
      actor_id: actor?.id ?? null,
      actor_login: actor?.login ?? "",
      action,
      target_type: targetType,
      target_id: targetId,
      meta,
    });
  } catch {
    // Audit must never break the main flow.
  }
}
