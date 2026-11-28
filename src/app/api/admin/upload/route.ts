import { NextResponse } from "next/server";
import { audit, canUpload, checkCsrf, getSession } from "@/lib/admin-auth";
import { getSupabaseAdmin, publicStorageUrl } from "@/lib/supabase";

const ALLOWED = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

function safeName(original: string, mime: string, dir: "covers" | "avatars"): string {
  const ext = ALLOWED.get(mime) ?? "bin";
  const base = original
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9а-яё-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const rand = [...crypto.getRandomValues(new Uint8Array(8))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${dir}/${new Date().toISOString().slice(0, 10)}-${Date.now().toString(36)}-${rand}-${base || "image"}.${ext}`;
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canUpload(session.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }
  if (!(await checkCsrf(req))) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const db = getSupabaseAdmin();
  if (!db) return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Ожидался multipart/form-data" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Поле file обязательно" }, { status: 400 });
  }
  // kind=avatar — картинка профиля автора (папка avatars/, лимит 2 МБ).
  const dir = form.get("kind") === "avatar" ? "avatars" : "covers";
  const maxBytes = dir === "avatars" ? MAX_AVATAR_BYTES : MAX_BYTES;
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Разрешены только png, jpg, webp, gif" }, { status: 400 });
  }
  if (file.size > maxBytes) {
    return NextResponse.json({ error: dir === "avatars" ? "Файл больше 2 МБ" : "Файл больше 5 МБ" }, { status: 400 });
  }

  const path = safeName(file.name, file.type, dir);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error } = await db.storage.from("news-images").upload(path, bytes, {
    contentType: file.type,
    upsert: false,
  });
  if (error) return NextResponse.json({ error: `Storage: ${error.message}` }, { status: 500 });

  // Two sizes for the price of one record: preview reuses the same file until
  // a resized variant pipeline is added; both URLs are stored in the article.
  const url = publicStorageUrl(path);
  await audit(session, dir === "avatars" ? "avatar.upload" : "image.upload", "storage", path, { size: file.size, mime: file.type });
  return NextResponse.json({ ok: true, path, url, previewUrl: url });
}
