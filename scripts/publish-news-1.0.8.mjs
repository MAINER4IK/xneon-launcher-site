/**
 * Публикация новости о релизе Xneon Launcher 1.0.8.
 *
 *   node scripts/publish-news-1.0.8.mjs
 *
 * Нужны SUPABASE_URL (или NEXT_PUBLIC_SUPABASE_URL) + SUPABASE_SERVICE_ROLE_KEY.
 * Идемпотентно по slug (upsert): повторный запуск обновляет запись и обложку.
 * Обложка — SVG, загружается в публичный bucket `news-images`.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

function loadDotEnvLocal() {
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

const SLUG = "xneon-launcher-1-0-8-perehod-s-electron-na-electrobun-2026-11-26";
const PUBLISHED_AT = "2026-11-26T07:41:49.000Z";
const CATEGORY = "Релизы";
const TITLE = "Xneon Launcher 1.0.8 — переход с Electron на Electrobun";
const SUBTITLE =
  "Bun и Electrobun вместо Electron: меньше памяти и размер установщика, Share, удалённое управление серверами и ручное обновление с 1.0.7";
const EXCERPT =
  "Xneon Launcher 1.0.8 перешёл с Electron на Bun и Electrobun: меньше памяти и размер установщика. В релизе — Share, удалённое управление серверами, датапаки, событийные темы, отзывы ModDex, MCP-серверы и веб-инструменты AI. Версии 1.0.7 и ниже обновляются вручную.";
const COVER_PATH = "covers/xneon-launcher-1.0.8-electrobun.png";
/** Обложка уже лежит в storage; файл нужен только для повторной загрузки. */
const COVER_FILE = process.env.NEWS_COVER_FILE || "";
const AUTHOR = "MAINER4IK";
const AUTHOR_AVATAR =
  "https://mlowbrmmwypuszvowcuy.supabase.co/storage/v1/object/public/news-images/authors/610841770833608745.gif";

const CONTENT = `Вышло обновление Xneon Launcher 1.0.8. В этой версии мы полностью отказались от Electron и переписали лаунчер на **Bun и Electrobun**.

Основной причиной перехода стало потребление ресурсов. Electron поставлял вместе с приложением собственный Chromium, хотя на Windows и macOS можно использовать уже имеющиеся в системе WebView. Переход на Electrobun позволил избавиться от этой зависимости, уменьшить потребление оперативной памяти и размер установщика.

На Linux пока остался CEF, поскольку WebKitGTK на данный момент хуже справляется с отрисовкой интерфейса лаунчера.

## ✨ Что нового

- **🤝 Share** — совместная работа над сборками. Теперь доступны ветки, Pull Requests, ревью, комментарии, слияния, история изменений и система ролей.
- **🖥️ Удалённое управление серверами** — можно предоставить другому пользователю доступ к своему локальному серверу через код приглашения. В зависимости от выданных прав он сможет просматривать файлы, консоль, список игроков, запускать и останавливать сервер и менять настройки.
- **🧩 Датапаки для серверов** — поиск, установка и удаление датапаков из Modrinth и CurseForge, а также добавление локальных файлов.
- **🎉 Событийные темы** — специальные темы, приуроченные к событиям, с возможностью автоматического применения.
- **⭐ Отзывы ModDex** — отзывы появились в карточках модов, датапаков и модпаков. Доступна сортировка по дате, оценке и полезности.
- **🔌 Поддержка MCP-серверов** — теперь к AI-агенту можно подключать внешние MCP-серверы и использовать предоставляемые ими инструменты.
- **🌐 Веб-инструменты AI-агента** — добавлены поиск в интернете и чтение веб-страниц. Также агент получил дополнительные возможности для работы с Share.

## ⚙️ Технические изменения

Вместе с переходом на Electrobun была проведена работа над внутренними подсистемами лаунчера.

Большинство из них переведено на нативные модули Bun: \`bun:sqlite\`, работу с файлами, архивами, процессами и нативными вызовами.

- **📦 \`@xnlc/archives\`** — единый сервис для работы с архивами. Распаковка, упаковка и чтение JAR, ZIP и XNTHEME теперь выполняются потоково, без необходимости загружать содержимое архивов целиком в оперативную память. Старый \`adm-zip\` больше не используется.
- **🔍 \`@xnlc/parser\`** — переработан анализ содержимого сборок: версия Minecraft, загрузчик и список установленных модов и ресурспаков теперь определяются единым анализатором в главном процессе.
- **🔧 Исправления** — ошибки в работе с модпаками, восстановлением сборок, SQLite, RetroAuth, Forge и NeoForge. Отдельно исправлено подключение к мультиплееру в Minecraft 1.16.5 при использовании офлайн-аккаунта.

## 🔄 Изменения системы обновлений

Важный момент, связанный с переходом на новый фреймворк, — изменение механизма обновления лаунчера.

Раньше Xneon Launcher использовал [electron-updater](https://www.electron.build/docs/), теперь вместо него используется [Hutch](https://docs.electrobun.dev/electrobun/guides/hutch/) — система обновлений Electrobun.

Из-за этого старые версии лаунчера **1.0.7 и ниже не могут автоматически обновиться до 1.0.8**. Старый механизм обновления несовместим с новым, поэтому обновление необходимо установить вручную.

После установки версии 1.0.8 автоматические обновления снова будут работать.

**Скачать Xneon Launcher 1.0.8:**

- 🐙 [GitHub Releases](https://github.com/XneonTeam/Xneon-Launcher/releases/tag/v1.0.8)
- 🌐 [Официальный сайт](https://launcher.xneon.org/#download)

## 🚀 Изменения в выпуске обновлений

Теперь новые сборки сначала будут появляться в ветке **beta** в формате pre-release. После проверки они будут переходить в **stable**.

Это позволит выпускать обновления чаще, а пользователи beta смогут получать новые функции раньше официального релиза.`;

async function main() {
  loadDotEnvLocal();
  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://mlowbrmmwypuszvowcuy.supabase.co";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    console.error("Нужно задать SUPABASE_SERVICE_ROLE_KEY (URL берётся из env или проекта сайта).");
    process.exit(1);
  }
  if (!/^[\x21-\x7e]+$/.test(serviceKey)) {
    console.error(
      "SUPABASE_SERVICE_ROLE_KEY содержит не-ASCII символы. Ключ — это JWT вида eyJhbGciOi..., скопируйте его целиком ещё раз.",
    );
    process.exit(1);
  }

  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const base = url.replace(/\/$/, "");

  if (COVER_FILE) {
    const bytes = readFileSync(COVER_FILE);
    const up = await db.storage.from("news-images").upload(COVER_PATH, bytes, {
      contentType: COVER_PATH.endsWith(".png") ? "image/png" : "image/svg+xml",
      upsert: true,
    });
    if (up.error) throw new Error(`storage: ${up.error.message}`);
  } else {
    console.log("Обложка не загружалась: задайте NEWS_COVER_FILE, чтобы обновить файл.");
  }

  const coverUrl = `${base}/storage/v1/object/public/news-images/${COVER_PATH}`;
  const { error } = await db.from("articles").upsert(
    {
      slug: SLUG,
      title: TITLE,
      subtitle: SUBTITLE,
      category: CATEGORY,
      excerpt: EXCERPT,
      cover_image_url: coverUrl,
      cover_preview_url: coverUrl,
      content: CONTENT,
      status: "published",
      published_at: PUBLISHED_AT,
      author_display: AUTHOR,
      author_display_avatar: AUTHOR_AVATAR,
    },
    { onConflict: "slug" },
  );
  if (error) throw new Error(error.message);

  console.log(`ok: ${base}/articles/${SLUG}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
