import type { Article } from "./articles";

/**
 * Fallback content used when Supabase is not configured (local dev / build without env).
 * Covers are inline SVG data-URIs generated at runtime: no files in /public, no hotlink.
 * Once NEXT_PUBLIC_SUPABASE_URL + keys are set, the DB becomes the single source of truth.
 */

function cover(seed: string, title: string, wide = false): string {
  const w = wide ? 1200 : 800;
  const h = wide ? 544 : 450;
  const hue = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 20);
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>` +
    `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
    `<stop offset='0' stop-color='hsl(${hue},70%,22%)'/>` +
    `<stop offset='1' stop-color='hsl(${(hue + 60) % 360},75%,12%)'/>` +
    `</linearGradient></defs>` +
    `<rect width='100%' height='100%' fill='url(#g)'/>` +
    `<g fill='none' stroke='rgba(255,255,255,0.12)' stroke-width='1'>` +
    Array.from({ length: 12 }, (_, i) => `<line x1='${(i + 1) * (w / 13)}' y1='0' x2='${(i + 1) * (w / 13)}' y2='${h}'/>`).join("") +
    Array.from({ length: 7 }, (_, i) => `<line x1='0' y1='${(i + 1) * (h / 8)}' x2='${w}' y2='${(i + 1) * (h / 8)}'/>`).join("") +
    `</g><text x='48' y='${h - 96}' font-family='sans-serif' font-size='34' font-weight='700' fill='rgba(255,255,255,0.92)'>${title}</text>` +
    `<text x='48' y='${h - 56}' font-family='sans-serif' font-size='20' fill='rgba(255,255,255,0.6)'>Xneon Launcher</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const MD1 = `## Что нового

Вышел **Xneon Launcher 2.4**: быстрее запуск, меньше потребление памяти и новый экран серверов на XN Connect.

### Главное

- Холодный старт стал быстрее примерно на 30% за счёт ленивой инициализации модов.
- XN Connect теперь переподключается сам при обрыве сети.
- AI-диагностика крашей объясняет причину простыми словами и предлагает решение.

> Обновиться можно прямо из лаунчера: раздел «О программе» → «Проверить обновления».

### Как обновиться

1. Откройте лаунчер и дождитесь проверки версии.
2. Нажмите «Установить обновление».
3. Перезапустите лаунчер — настройки и миры сохранятся.

\`\`\`text
Профиль: release-1.21
Java: 21 (авто)
Память: 4 ГБ
\`\`\`

Полный список изменений — в разделе загрузок на главной странице сайта.`;

const MD2 = `## О чём это руководство

Разбираем частые причины вылетов: нехватка памяти, конфликт модов и старая Java.

### Быстрая диагностика

- Откройте последний лог из раздела «Логи».
- Нажмите «Анализ с AI» — лаунчер подсветит виновный мод.
- Попробуйте отключить половину модов и повторить запуск.

### Выделяем память правильно

| Оперативная память ПК | Рекомендация |
| --- | --- |
| 8 ГБ | 3–4 ГБ игре |
| 16 ГБ | 4–6 ГБ игре |
| 32 ГБ | 6–8 ГБ игре |

> Больше не значит лучше: слишком большой heap увеличивает паузы GC.

Если ничего не помогло — экспортируйте сборку и отправьте лог в Discord сообщества.`;

const MD3 = `## Новый сезон серверов

Запускаем публичные серверы Xneon без хамачи и проброса портов: создайте мир, нажмите «Открыть для друзей» и отправьте им код комнаты.

### Что внутри

- Выживание с кланами и аукционом.
- Мини-игры: BedWars, SkyWars и паркур.
- Античит и ежедневные бэкапы мира.

### Как зайти

1. Обновите лаунчер до последней версии.
2. Откройте вкладку «Серверы».
3. Выберите «Xneon Community» и нажмите «Играть».

Ждём всех на открытии — первые игроки получат памятный плащ в профиле Xneon.`;

export const FALLBACK_CATEGORIES = ["Обновления", "Релизы", "Руководства"];

export const FALLBACK_ARTICLES: Article[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "xneon-2-4-bystree-zapusk-i-xn-connect",
    title: "Xneon 2.4: быстрый запуск и стабильный XN Connect",
    subtitle: "Ленивая инициализация модов, автопереподключение и умная AI-диагностика",
    category: "Обновления",
    excerpt:
      "Разбираем релиз 2.4: запуск стал заметно быстрее, XN Connect держит соединение, а AI-анализ крашей подсказывает решение.",
    cover_image_url: cover("xneon-2-4", "Xneon 2.4", true),
    cover_preview_url: cover("xneon-2-4", "Xneon 2.4"),
    content: MD1,
    status: "published",
    author_id: null,
    author_login: "Xneon Team",
    published_at: "2026-10-10T12:00:00.000Z",
    created_at: "2026-10-10T12:00:00.000Z",
    updated_at: "2026-10-10T12:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    slug: "diagnostika-vyletov-operativnaya-pamyat-i-mody",
    title: "Вылетает Minecraft? Диагностируем за 5 минут",
    subtitle: "Память, моды и Java: пошаговый разбор самых частых крашей",
    category: "Руководства",
    excerpt:
      "Пошаговое руководство: как найти виновника вылета через логи и AI-анализ, сколько памяти выделять и как мирить моды.",
    cover_image_url: cover("crash-guide", "Гайд: краши", true),
    cover_preview_url: cover("crash-guide", "Гайд: краши"),
    content: MD2,
    status: "published",
    author_id: null,
    author_login: "Xneon Team",
    published_at: "2026-10-05T12:00:00.000Z",
    created_at: "2026-10-05T12:00:00.000Z",
    updated_at: "2026-10-05T12:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    slug: "otkrytie-sezona-community-serverov",
    title: "Открытие сезона community-серверов Xneon",
    subtitle: "Выживание, мини-игры и игра с друзьями без проброса портов",
    category: "Релизы",
    excerpt:
      "Открываем новый сезон публичных серверов: выживание с кланами, BedWars и SkyWars. Заходите прямо из лаунчера.",
    cover_image_url: cover("season", "Новый сезон", true),
    cover_preview_url: cover("season", "Новый сезон"),
    content: MD3,
    status: "published",
    author_id: null,
    author_login: "Xneon Team",
    published_at: "2026-09-28T12:00:00.000Z",
    created_at: "2026-09-28T12:00:00.000Z",
    updated_at: "2026-09-28T12:00:00.000Z",
  },
];
