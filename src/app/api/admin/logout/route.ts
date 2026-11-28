import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CSRF_COOKIE, SESSION_COOKIE, audit, getSession } from "@/lib/admin-auth";

export async function POST() {
  const session = await getSession();
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
  if (session) {
    await audit({ id: session.id, login: session.login }, "logout", "admin_user", session.id);
  }
  return NextResponse.json({ ok: true });
}
