/**
 * Импорт новостей из Discord-канала в Supabase (articles).
 * - скачивает эмодзи/вложения/аватары через прокси FlClash (127.0.0.1:7890),
 * - заливает их в публичный бакет news-images,
 * - конвертирует Discord markdown → markdown сайта,
 * - вставляет статьи с исходными датами и авторами.
 * Запуск: node import-discord-news.mjs [--dry]
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const PROXY = "http://127.0.0.1:7890";
const TEMP = process.env.TEMP + "/opencode";
const PROJECT = "C:/Users/MAINER4IK/Downloads/sitexnl";
const DRY = process.argv.includes("--dry");

// ─── config ───────────────────────────────────────────────────────────────────
const NEWS_IDS = [
  "1560349926058102946", "1556762381365809272", "1555923655840636993",
  "1551997021643087973", "1548206199756034050", "1540994271690231828",
  "1537854570645159946", "1535241400201781248", "1534800498719326238",
  "1532873183751835932", "1531706326068105436", "1484833189372366868",
  "1360969166290419722", "1356636697315770451", "1355400194153512981",
  "1353568203208396855", "1349002451012943883", "1320782052546707576",
  "1320398259751223387", "1312706375423623170", "1312527099843575830",
  "1310176079662551062", "1306969527434608640", "1304756758471770153",
  "1301769565855813632", "1299053287731101787", "1293222513626579007",
  "1289962794246082712", "1283555963667742821",
];

const MENTION_NAMES = {
  "712937901716930660": "Lanes1k",
  "1094289980777574501": "Sashlbl4ok",
};

// ─── env ──────────────────────────────────────────────────────────────────────
function readEnv() {
  const env = fs.readFileSync(PROJECT + "/.env.local", "utf8");
  const get = (k) => env.match(new RegExp("^" + k + "=(.*)$", "m"))?.[1]?.trim() ?? "";
  return {
    url: get("NEXT_PUBLIC_SUPABASE_URL"),
    key: get("SUPABASE_SERVICE_ROLE_KEY"),
  };
}
const { url: SB_URL, key: SB_KEY } = readEnv();

// ─── helpers ──────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function curlDownload(targetUrl, destPath) {
  execFileSync("curl.exe", [
    "-sS", "-L", "-x", PROXY,
    "--max-time", "60",
    "-o", destPath,
    "-w", "%{http_code}",
    targetUrl,
  ], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const size = fs.statSync(destPath).size;
  if (size === 0) throw new Error("empty download: " + targetUrl);
  return size;
}

const MIME_EXT = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp",
  "image/gif": "gif", "image/svg+xml": "svg",
};

async function storageUpload(path, filePath, contentType) {
  const res = await fetch(`${SB_URL}/storage/v1/object/news-images/${path}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${SB_KEY}`,
      apikey: SB_KEY,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: fs.readFileSync(filePath),
  });
  if (!res.ok) throw new Error(`upload ${path}: ${res.status} ${await res.text()}`);
  return `${SB_URL}/storage/v1/object/public/news-images/${path}`;
}

// ─── text conversion ──────────────────────────────────────────────────────────
function cleanInline(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")   // markdown-картинки (эмоджи)
    .replace(/<a?:\w+:\d+>/g, "")          // кастом-эмоджи (заменяются заранее)
    .replace(/<@!?&?\d+>/g, "")             // упоминания
    .replace(/@everyone\b/g, "")
    .replace(/\|\|([^|]+)\|\|/g, "$1")      // спойлеры → открытый текст
    .replace(/\*\*/g, "")
    .replace(/[*_`~]/g, "")
    .replace(/:?no_entry_sign:?:/g, "🚫")
    .replace(/\s+/g, " ")
    .trim();
}

function plainExcerpt(markdown, max = 250) {
  const t = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? t.slice(0, max).trimEnd() + "…" : t;
}

function pickCategory(title, body) {
  const s = title + " " + body;
  if (/CoverTeam|тестировщик/i.test(s)) return "Сообщество";
  if (/Вышло обновление|Вышел совершенно|бета-версия|альфа-версия|обновления 1\.0|версии 1\.\d|версии 2\.0/i.test(s))
    return "Релизы";
  return "Обновления";
}

const slugMap = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya" };
function slugify(input) {
  return input.toLowerCase().split("").map((ch) => slugMap[ch] ?? ch).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
}

// ─── main ─────────────────────────────────────────────────────────────────────
const raw = fs.readFileSync(`${TEMP}/disc-all.json`, "utf8").replace(/^\uFEFF/, "");
const all = JSON.parse(raw);
const messages = all.filter((m) => NEWS_IDS.includes(m.id));
if (messages.length !== NEWS_IDS.length) {
  console.warn(`WARN: found ${messages.length}/${NEWS_IDS.length} messages`);
}

// 1. Собираем ассеты
const assets = []; // {kind, key, url, contentType, ext}
const emojiTokens = new Map(); // "name:id" -> {animated}

for (const msg of messages) {
  const content = msg.content || "";
  // эмоджи
  for (const mm of content.matchAll(/<(a?):(\w+):(\d+)>/g)) {
    const key = `${mm[2]}:${mm[3]}`;
    if (!emojiTokens.has(key)) {
      emojiTokens.set(key, { animated: mm[1] === "a", name: mm[2], id: mm[3] });
    }
  }
  // вложения-картинки
  (msg.attachments || []).forEach((a, i) => {
    if ((a.content_type || "").startsWith("image/")) {
      assets.push({
        kind: "attachment", key: `discord/${msg.id}-${i}`,
        url: a.url, contentType: a.content_type,
        ext: MIME_EXT[a.content_type] || "png",
      });
    }
  });
  // embed-картинка (когда контент пустой или есть image-embed)
  for (const e of msg.embeds || []) {
    const img = e.image?.url || (e.type === "image" ? e.thumbnail?.url : null);
    const proxy = e.image?.proxy_url || e.thumbnail?.proxy_url;
    // только контентные картинки (imgur); аватары boosty пропускаем
    if (img && /i\.imgur\.com/.test(img)) {
      assets.push({
        kind: "embed", key: `discord/embed-${msg.id}`,
        // imgur режет прямые запросы (429) — берём Discord proxy_url
        url: proxy || img, contentType: e.image?.content_type || e.thumbnail?.content_type || "image/png",
        ext: "png",
      });
    }
  }
}

// эмоджи → ассеты
for (const e of emojiTokens.values()) {
  const ext = e.animated ? "gif" : "png";
  assets.push({
    kind: "emoji", key: `emoji/${e.id}`, ext,
    url: `https://cdn.discordapp.com/emojis/${e.id}.${ext}?size=96`,
    contentType: e.animated ? "image/gif" : "image/png",
  });
}

// аватары авторов
const authorInfo = new Map();
for (const msg of messages) {
  const a = msg.author;
  if (authorInfo.has(a.id)) continue;
  const display = a.global_name || a.username;
  let avatarUrl = "";
  if (a.avatar) {
    const animated = a.avatar.startsWith("a_");
    const ext = animated ? "gif" : "png";
    avatarUrl = `https://cdn.discordapp.com/avatars/${a.id}/${a.avatar}.${ext}?size=128`;
    assets.push({
      kind: "avatar", key: `authors/${a.id}`, ext,
      url: avatarUrl, contentType: animated ? "image/gif" : "image/png",
      authorId: a.id,
    });
  }
  authorInfo.set(a.id, { display, avatarKey: a.avatar ? `authors/${a.id}` : "" });
}

console.log(`assets to process: ${assets.length} (${emojiTokens.size} emoji)`);

// 2. Скачиваем и заливаем
const uploaded = new Map(); // key -> public url
const failed = [];
fs.mkdirSync(`${TEMP}/dl`, { recursive: true });

for (const a of assets) {
  const fileExt = a.url.includes(".gif") || a.contentType === "image/gif" ? "gif" : (a.ext || "bin");
  const local = `${TEMP}/dl/${a.key.replace(/\//g, "_")}.${fileExt}`;
  try {
    if (!fs.existsSync(local) || fs.statSync(local).size === 0) {
      curlDownload(a.url, local);
      await sleep(150);
    }
    const path = `${a.key}.${fileExt}`;
    const publicUrl = await storageUpload(path, local, a.contentType);
    uploaded.set(a.key, publicUrl);
    await sleep(80);
  } catch (err) {
    failed.push(`${a.key}: ${err.message}`);
    console.error("FAIL", a.key, err.message.slice(0, 120));
  }
}
if (failed.length) console.warn(`uploads failed: ${failed.length}`);

// 3. Конвертация сообщений → статьи
function convertContent(msg) {
  let text = msg.content || "";
  const embed = (msg.embeds || [])[0];

  // embed-only сообщение (пустой контент, есть rich embed)
  if (!text.trim() && embed && (embed.description || embed.title)) {
    text = `${embed.title ? `**${embed.title}**\n\n` : ""}${embed.description || ""}`;
  }

  // спойлеры раскрываем
  text = text.replace(/\|\|([^|]+)\|\|/g, "$1");

  // кастом-эмоджи → markdown картинки
  text = text.replace(/<(a?):(\w+):(\d+)>/g, (_, _a, name, id) => {
    const url = uploaded.get(`emoji/${id}`);
    return url ? `![${name}](${url})` : "";
  });

  // ascii-эмодзи Discord
  text = text.replace(/:no_entry_sign:/g, "🚫");

  // упоминания пользователей → имена, роли → ничего, @everyone → ничего
  text = text.replace(/<@!?(\d+)>/g, (_, id) => MENTION_NAMES[id] || "");
  text = text.replace(/<@&\d+>/g, "");
  text = text.replace(/@everyone\b/g, "");

  // одиночный перенос → hard break (сохраняем вид Discord)
  text = text.replace(/([^\n])\n(?!\n)/g, "$1  \n");

  // вложения-картинки (кроме первой — она станет обложкой, добавим ниже отдельно)
  return text.trim();
}

function extractTitle(msg, contentMd) {
  // первый абзац, очищенный
  const firstPara = (contentMd.split(/\n{2,}/)[0] || "").split("\n")[0];
  let t = cleanInline(firstPara);
  // убрать висящие ссылки/хвосты
  t = t.replace(/https?:\/\/\S+/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
  if (t.length > 160) t = t.slice(0, 160).trimEnd();
  if (t.length < 3) t = (cleanInline(msg.content) || "Новость").slice(0, 160);
  return t;
}

const articles = [];
const seenSlugs = new Set();

for (const msg of messages) {
  let content = convertContent(msg);

  // первая вложение-картинка → обложка + не дублируем в контенте
  const firstAtt = assets.find((a) => a.kind === "attachment" && a.key.startsWith(`discord/${msg.id}-`));
  const coverUrl = firstAtt ? (uploaded.get(firstAtt.key) || "") : "";

  const title = extractTitle(msg, content);

  // убрать из контента абзацы, повторяющие заголовок (дубль у бот-постов)
  const titlePlain = cleanInline(title).toLowerCase();
  const paras = content.split(/\n{2,}/);
  const kept = paras.filter((p) => cleanInline(p).toLowerCase() !== titlePlain);
  content = kept.join("\n\n");

  // вложения-картинки в конец контента (кроме обложки)
  const imgAtts = assets.filter((a) => a.kind === "attachment" && a.key.startsWith(`discord/${msg.id}-`));
  const embedAtt = assets.find((a) => a.kind === "embed" && a.key === `discord/embed-${msg.id}`);
  const appendImages = [];
  for (const a of imgAtts.slice(coverUrl ? 1 : 0)) {
    const u = uploaded.get(a.key);
    if (u) appendImages.push(`![изображение](${u})`);
  }
  if (embedAtt) {
    const u = uploaded.get(embedAtt.key);
    if (u && !content.includes(u)) appendImages.push(`![изображение](${u})`);
  }
  if (appendImages.length) content = content + "\n\n" + appendImages.join("\n\n");

  // обложка: первая картинка, иначе embed image
  let cover = coverUrl;
  if (!cover && embedAtt) cover = uploaded.get(embedAtt.key) || "";

  const date = msg.timestamp.slice(0, 10);
  let slug = `${slugify(title) || "news"}-${date}`;
  if (seenSlugs.has(slug)) slug = `${slug}-2`;
  seenSlugs.add(slug);

  const author = authorInfo.get(msg.author.id);
  const authorAvatar = author?.avatarKey ? (uploaded.get(author.avatarKey) || "") : "";

  articles.push({
    slug,
    title,
    subtitle: "",
    category: pickCategory(title, content),
    excerpt: plainExcerpt(content),
    cover_image_url: cover,
    cover_preview_url: cover,
    content,
    status: "published",
    author_id: null,
    author_display: author?.display || "",
    author_display_avatar: authorAvatar,
    published_at: msg.timestamp,
  });
}

console.log(`\narticles prepared: ${articles.length}`);
for (const a of articles) {
  console.log(` ${a.published_at.slice(0, 10)} [${a.category}] ${a.title.slice(0, 70)}`);
}

if (DRY) {
  fs.writeFileSync(`${TEMP}/articles-dry.json`, JSON.stringify(articles, null, 2));
  console.log("\nDRY: saved to articles-dry.json");
  process.exit(0);
}

// 4. Вставка (upsert по slug — повторный запуск не создаёт дублей)
const res = await fetch(`${SB_URL}/rest/v1/articles?on_conflict=slug`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${SB_KEY}`,
    apikey: SB_KEY,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=representation",
  },
  body: JSON.stringify(articles),
});
const body = await res.text();
if (!res.ok) {
  console.error("INSERT FAILED", res.status, body);
  process.exit(1);
}
const rows = JSON.parse(body);
console.log(`\ninserted/upserted: ${rows.length}`);
