/**
 * Загрузка 2–3 тестовых новостей про лаунчер Xneon.
 *
 *   node scripts/seed-articles.ts
 *
 * Идемпотентно по slug (upsert). Обложки-заглушки генерируются как SVG
 * и загружаются в публичный bucket `news-images` — в репозитории картинок нет.
 * Нужны SUPABASE_URL (или NEXT_PUBLIC_SUPABASE_URL) + SUPABASE_SERVICE_ROLE_KEY
 * и применённая миграция supabase/migrations/0001_news.sql.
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

function svgCover(title: string, hue: number): string {
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='544'>` +
    `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
    `<stop offset='0' stop-color='hsl(${hue},70%,22%)'/>` +
    `<stop offset='1' stop-color='hsl(${(hue + 60) % 360},75%,12%)'/>` +
    `</linearGradient></defs>` +
    `<rect width='100%' height='100%' fill='url(#g)'/>` +
    `<text x='64' y='420' font-family='sans-serif' font-size='56' font-weight='700' fill='rgba(255,255,255,0.92)'>${title}</text>` +
    `<text x='64' y='472' font-family='sans-serif' font-size='28' fill='rgba(255,255,255,0.6)'>Xneon Launcher</text></svg>`
  );
}

interface SeedArticle {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  excerpt: string;
  content: string;
  published_at: string;
  hue: number;
  coverTitle: string;
}

const ARTICLES: SeedArticle[] = [
  {
    slug: "xneon-2-4-bystree-zapusk-i-xn-connect",
    title: "Xneon 2.4: быстрый запуск и стабильный XN Connect",
    subtitle: "Ленивая инициализация модов, автопереподключение и умная AI-диагностика",
    category: "Обновления",
    excerpt:
      "Разбираем релиз 2.4: запуск стал заметно быстрее, XN Connect держит соединение, а AI-анализ крашей подсказывает решение.",
    content: `## Что нового\n\nВышел **Xneon Launcher 2.4**: быстрее запуск, меньше потребление памяти и новый экран серверов на XN Connect.\n\n### Главное\n\n- Холодный старт стал быстрее примерно на 30% за счёт ленивой инициализации модов.\n- XN Connect теперь переподключается сам при обрыве сети.\n- AI-диагностика крашей объясняет причину простыми словами и предлагает решение.\n\n> Обновиться можно прямо из лаунчера: раздел «О программе» → «Проверить обновления».\n\n### Как обновиться\n\n1. Откройте лаунчер и дождитесь проверки версии.\n2. Нажмите «Установить обновление».\n3. Перезапустите лаунчер — настройки и миры сохранятся.\n\nПолный список изменений — в разделе загрузок на главной странице сайта.`,
    published_at: "2026-10-10T12:00:00.000Z",
    hue: 25,
    coverTitle: "Xneon 2.4",
  },
  {
    slug: "diagnostika-vyletov-operativnaya-pamyat-i-mody",
    title: "Вылетает Minecraft? Диагностируем за 5 минут",
    subtitle: "Память, моды и Java: пошаговый разбор самых частых крашей",
    category: "Руководства",
    excerpt:
      "Пошаговое руководство: как найти виновника вылета через логи и AI-анализ, сколько памяти выделять и как мирить моды.",
    content: `## О чём это руководство\n\nРазбираем частые причины вылетов: нехватка памяти, конфликт модов и старая Java.\n\n### Быстрая диагностика\n\n- Откройте последний лог из раздела «Логи».\n- Нажмите «Анализ с AI» — лаунчер подсветит виновный мод.\n- Попробуйте отключить половину модов и повторить запуск.\n\n> Больше памяти — не значит лучше: слишком большой heap увеличивает паузы GC.\n\n### Выделяем память правильно\n\n| Оперативная память ПК | Рекомендация |\n| --- | --- |\n| 8 ГБ | 3–4 ГБ игре |\n| 16 ГБ | 4–6 ГБ игре |\n| 32 ГБ | 6–8 ГБ игре |\n\nЕсли ничего не помогло — экспортируйте сборку и отправьте лог в Discord сообщества.`,
    published_at: "2026-10-05T12:00:00.000Z",
    hue: 150,
    coverTitle: "Гайд: краши",
  },
  {
    slug: "otkrytie-sezona-community-serverov",
    title: "Открытие сезона community-серверов Xneon",
    subtitle: "Выживание, мини-игры и игра с друзьями без проброса портов",
    category: "Релизы",
    excerpt:
      "Открываем новый сезон публичных серверов: выживание с кланами, BedWars и SkyWars. Заходите прямо из лаунчера.",
    content: `## Новый сезон серверов\n\nЗапускаем публичные серверы Xneon без хамачи и проброса портов: создайте мир, нажмите «Открыть для друзей» и отправьте им код комнаты.\n\n### Что внутри\n\n- Выживание с кланами и аукционом.\n- Мини-игры: BedWars, SkyWars и паркур.\n- Античит и ежедневные бэкапы мира.\n\n### Как зайти\n\n1. Обновите лаунчер до последней версии.\n2. Откройте вкладку «Серверы».\n3. Выберите «Xneon Community» и нажмите «Играть».\n\nЖдём всех на открытии — первые игроки получат памятный плащ в профиле Xneon.`,
    published_at: "2026-09-28T12:00:00.000Z",
    hue: 265,
    coverTitle: "Новый сезон",
  },
];

async function main(): Promise<void> {
  loadDotEnvLocal();
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("Нужно задать SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const base = url.replace(/\/$/, "");

  for (const a of ARTICLES) {
    const path = `covers/seed-${a.slug}.svg`;
    const svg = svgCover(a.coverTitle, a.hue);
    const up = await db.storage.from("news-images").upload(path, Buffer.from(svg, "utf8"), {
      contentType: "image/svg+xml",
      upsert: true,
    });
    if (up.error) {
      console.error(`Storage upload ${path}: ${up.error.message}`);
      console.error("Подсказка: примените миграцию (supabase db push) — она создаёт bucket news-images.");
      process.exit(1);
    }
    const coverUrl = `${base}/storage/v1/object/public/news-images/${path}`;
    const { error } = await db.from("articles").upsert(
      {
        slug: a.slug,
        title: a.title,
        subtitle: a.subtitle,
        category: a.category,
        excerpt: a.excerpt,
        cover_image_url: coverUrl,
        cover_preview_url: coverUrl,
        content: a.content,
        status: "published",
        published_at: a.published_at,
      },
      { onConflict: "slug" },
    );
    if (error) throw new Error(error.message);
    console.log(`ok: ${a.slug}`);
  }
  console.log("Готово: 3 тестовые новости опубликованы.");
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
