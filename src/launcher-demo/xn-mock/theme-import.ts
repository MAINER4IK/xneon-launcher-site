import { unzipSync, strFromU8 } from "fflate"
type Theme = any

const maxArchive = 128 * 1024 * 1024
const maxMedia = 64 * 1024 * 1024
const maxManifest = 1024 * 1024
const assetPattern = /^[a-f0-9]{64}\.(?:css|png|jpg|jpeg|webp|gif|avif|bmp|svg|mp4|webm|ogv|ttf|otf|woff2|woff)$/
const assetRefs = /xnl-theme:\/\/asset\/([a-f0-9]{64}\.(?:css|png|jpg|jpeg|webp|gif|avif|bmp|svg|mp4|webm|ogv|ttf|otf|woff2|woff))/g
const assetUrls = new Map<string, string>()
const mime: Record<string, string> = { css: "text/css", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", avif: "image/avif", bmp: "image/bmp", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", ogv: "video/ogg", ttf: "font/ttf", otf: "font/otf", woff: "font/woff", woff2: "font/woff2" }

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("xneon-demo-theme-assets", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("assets")
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function saveAssets(assets: Map<string, Uint8Array>) {
  const database = await db()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("assets", "readwrite")
      for (const [name, bytes] of assets) transaction.objectStore("assets").put(bytes, name)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally { database.close() }
}
async function readAsset(name: string): Promise<Uint8Array | undefined> {
  const database = await db()
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction("assets", "readonly").objectStore("assets").get(name)
      request.onsuccess = () => resolve(request.result as Uint8Array | undefined)
      request.onerror = () => reject(request.error)
    })
  } finally { database.close() }
}

// Проверяем размеры из центрального каталога до распаковки, чтобы архив не мог
// неожиданно выделить слишком много памяти в браузере.
function validateZip(bytes: Uint8Array) {
  if (bytes.length > maxArchive || bytes.length < 22) throw new Error("Архив темы слишком большой или повреждён")
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= Math.max(0, bytes.length - 65557) && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error("Некорректный архив темы")
  const count = view.getUint16(end + 10, true)
  if (count > 1024 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true)) throw new Error("Недопустимый архив темы")
  let cursor = view.getUint32(end + 16, true), total = 0
  const names = new Set<string>()
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > end || view.getUint32(cursor, true) !== 0x02014b50) throw new Error("Некорректный каталог архива")
    const size = view.getUint32(cursor + 24, true), compressed = view.getUint32(cursor + 20, true)
    const nameLength = view.getUint16(cursor + 28, true), extra = view.getUint16(cursor + 30, true), comment = view.getUint16(cursor + 32, true)
    if (cursor + 46 + nameLength + extra + comment > end || compressed === 0xffffffff || size === 0xffffffff) throw new Error("Недопустимый архив темы")
    const name = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength))
    if (names.has(name) || (name !== "theme.json" && (!name.startsWith("assets/") || !assetPattern.test(name.slice(7))))) throw new Error("Недопустимый файл в архиве темы")
    names.add(name)
    if (size > (name === "theme.json" ? maxManifest : maxMedia) || (total += size) > maxArchive) throw new Error("Файлы темы слишком большие")
    cursor += 46 + nameLength + extra + comment
  }
  if (!names.has("theme.json")) throw new Error("В архиве нет theme.json")
}

async function urlForAsset(name: string, visiting = new Set<string>()): Promise<string> {
  const existing = assetUrls.get(name)
  if (existing) return existing
  if (!assetPattern.test(name) || visiting.has(name)) throw new Error("Некорректная ссылка на файл темы")
  const bytes = await readAsset(name)
  if (!bytes) throw new Error(`В архиве нет файла темы: ${name}`)
  visiting.add(name)
  let blob: Blob
  if (name.endsWith(".css")) {
    let text = strFromU8(bytes)
    const references = [...text.matchAll(assetRefs)]
    for (const match of references) text = text.replaceAll(match[0], await urlForAsset(match[1], visiting))
    blob = new Blob([text], { type: "text/css" })
  } else {
    blob = new Blob([new Uint8Array(bytes)], { type: mime[name.split(".").at(-1) ?? ""] })
  }
  visiting.delete(name)
  const url = URL.createObjectURL(blob)
  assetUrls.set(name, url)
  return url
}
export async function hydrateThemeAssets(theme: Theme): Promise<Theme> {
  let json = JSON.stringify(theme)
  for (const match of [...json.matchAll(assetRefs)]) json = json.replaceAll(match[0], await urlForAsset(match[1]))
  return JSON.parse(json) as Theme
}
export function portableThemesJson(themes: Theme[]): string {
  let json = JSON.stringify(themes)
  for (const [name, url] of assetUrls) json = json.replaceAll(url, `xnl-theme://asset/${name}`)
  return json
}
export async function parseThemeBundle(file: File): Promise<Theme> {
  if (!/\.xntheme$/i.test(file.name)) throw new Error("Выберите файл .xntheme")
  if (file.size > maxArchive) throw new Error("Архив темы слишком большой")
  const bytes = new Uint8Array(await file.arrayBuffer())
  validateZip(bytes)
  const entries = unzipSync(bytes)
  const manifest = JSON.parse(strFromU8(entries["theme.json"])) as { format?: string; version?: number; theme?: Theme }
  const theme = manifest.theme
  if (manifest.format !== "xneon-theme" || manifest.version !== 1 || !theme || typeof theme.id !== "string" || !theme.id || typeof theme.name !== "string" || !theme.name.trim() || ![theme.primary, theme.accent].every(c => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c))) throw new Error("Неподдерживаемый или повреждённый файл темы")
  const assets = new Map<string, Uint8Array>()
  for (const [path, data] of Object.entries(entries)) {
    if (path === "theme.json") continue
    const name = path.slice(7)
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(data))), n => n.toString(16).padStart(2, "0")).join("")
    if (!assetPattern.test(name) || hash !== name.slice(0,64)) throw new Error("Контрольная сумма файла темы не совпадает")
    assets.set(name, data)
  }
  for (const [, name] of JSON.stringify(theme).matchAll(assetRefs)) if (!assets.has(name)) throw new Error(`В архиве нет файла темы: ${name}`)
  for (const [name, data] of assets) if (name.endsWith(".css")) for (const [, ref] of strFromU8(data).matchAll(assetRefs)) if (!assets.has(ref)) throw new Error(`В архиве нет файла темы: ${ref}`)
  await saveAssets(assets)
  return hydrateThemeAssets(theme)
}
export function chooseThemeFile(): Promise<File | null> {
  return new Promise(resolve => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".xntheme"
    input.style.display = "none"
    document.body.append(input)
    let done = false
    const finish = (file: File | null) => { if (done) return; done = true; input.remove(); resolve(file) }
    input.addEventListener("change", () => finish(input.files?.[0] ?? null), { once: true })
    input.addEventListener("cancel", () => finish(null), { once: true })
    input.click()
  })
}
