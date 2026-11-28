import { NextResponse } from "next/server";
import { getSession } from "@/lib/admin-auth";

/** Current session info for the admin UI shell. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  return NextResponse.json({ user: { id: session.id, login: session.login, role: session.role } });
}

/** Dashboard stats: counts + recent audit entries (owner/editor/moderator all can view). */
export async function POST() {
  return GET();
}
