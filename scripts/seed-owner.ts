/**
 * Одноразовый seed первого владельца CMS.
 *
 * Запуск (пароль только через env, никогда не коммитить):
 *   OWNER_LOGIN=MAINER4IK OWNER_PASSWORD=*** node scripts/seed-owner.ts
 *
 * Переменные берутся из process.env + .env.local (который в .gitignore).
 * Идемпотентно: если логин уже есть — обновляет роль owner, активность и хеш пароля.
 * В БД хранится только хеш (bcrypt, cost 12). Пароль не логируется.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

function loadDotEnvLocal(): void {
  const p = join(process.cwd(), ".env.local");
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#") || !t.includes("=")) continue;
    const i = t.indexOf("=");
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
  }
}

async function main(): Promise<void> {
  loadDotEnvLocal();

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const login = process.env.OWNER_LOGIN;
  const password = process.env.OWNER_PASSWORD;

  if (!url || !serviceKey) {
    console.error("Нужно задать SUPABASE_URL (или NEXT_PUBLIC_SUPABASE_URL) и SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }
  if (!login || !password) {
    console.error("Нужно задать OWNER_LOGIN и OWNER_PASSWORD в окружении.");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("OWNER_PASSWORD короче 8 символов.");
    process.exit(1);
  }

  const { createClient } = await import("@supabase/supabase-js");
  const { default: bcrypt } = await import("bcryptjs");
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data: existing } = await db
    .from("admin_users")
    .select("id,login,role,is_active")
    .eq("login", login)
    .maybeSingle();

  const password_hash: string = await bcrypt.hash(password, 12);

  if (existing) {
    const row = existing as { id: string; login: string };
    const { error } = await db
      .from("admin_users")
      .update({ password_hash, role: "owner", is_active: true })
      .eq("id", row.id);
    if (error) throw new Error(error.message);
    console.log(`owner "${login}" уже существовал — права и пароль обновлены.`);
  } else {
    const { error } = await db
      .from("admin_users")
      .insert({ login, password_hash, role: "owner", is_active: true });
    if (error) throw new Error(error.message);
    console.log(`owner "${login}" создан.`);
  }

  await db.from("audit_log").insert({
    actor_login: login,
    action: "seed.owner",
    target_type: "admin_user",
    target_id: login,
  });
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
