// Идентичность — по пикселям, а не по упаковке PNG или адресу CDN.
// Разделение серверного профиля и локальной библиотеки следует модели Modrinth App:
// https://github.com/modrinth/code/blob/main/packages/app-lib/src/api/minecraft_skins.rs
// Реализация своя; Rust/Tauri-код и интерфейс Modrinth не копируются.
//
// Браузерная адаптация демо: в приложении PNG разбирает `pngjs`, а хэш считает
// `node:crypto`. В браузере этих модулей нет, поэтому здесь маленький
// синхронный декодер PNG (8-бит RGBA без интерлейса — формат скинов Minecraft)
// и некриптографический стабильный хэш для локальных ключей дедупликации.
import { inflateSync } from "fflate"

export const MAX_TEXTURE_BYTES = 1024 * 1024
const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]

/** Минимальный результат декодирования: пиксели RGBA и размеры. */
export type SkinTexture = {
  width: number
  height: number
  data: Uint8Array
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

/** Собирает IDAT и снимает фильтры scanline'ов. */
function decodeRgba(width: number, height: number, idat: Uint8Array): Uint8Array | null {
  let raw: Uint8Array
  try {
    raw = inflateSync(idat)
  } catch {
    return null
  }
  const stride = width * 4
  if (raw.length < height * (stride + 1)) return null
  const out = new Uint8Array(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const rowStart = y * (stride + 1) + 1
    const outStart = y * stride
    for (let x = 0; x < stride; x++) {
      const value = raw[rowStart + x]
      const left = x >= 4 ? out[outStart + x - 4] : 0
      const up = y > 0 ? out[outStart - stride + x] : 0
      const upLeft = y > 0 && x >= 4 ? out[outStart - stride + x - 4] : 0
      const predictor = filter === 0 ? 0
        : filter === 1 ? left
        : filter === 2 ? up
        : filter === 3 ? Math.floor((left + up) / 2)
        : filter === 4 ? paeth(left, up, upLeft)
        : -1
      if (predictor < 0) return null
      out[outStart + x] = (value + predictor) & 0xff
    }
  }
  return out
}

export function decodeSkinTexture(data: unknown): SkinTexture | null {
  if (!(data instanceof Uint8Array) || data.length < 33 || data.length > MAX_TEXTURE_BYTES) return null
  if (!SIGNATURE.every((byte, i) => data[i] === byte)) return null
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  // Проверяем размеры до распаковки, а не после выделения памяти PNG-декодером.
  const width = view.getUint32(16)
  const height = view.getUint32(20)
  if (width !== 64 || ![32, 64].includes(height)) return null
  // Скины всегда 8-бит RGBA без интерлейса; остальное считаем неподходящим.
  if (data[24] !== 8 || data[25] !== 6 || data[28] !== 0) return null

  const idatParts: Uint8Array[] = []
  let offset = 8
  while (offset + 12 <= data.length) {
    const length = readUint32(data, offset)
    const type = String.fromCharCode(data[offset + 4], data[offset + 5], data[offset + 6], data[offset + 7])
    const start = offset + 8
    const end = start + length
    if (end + 4 > data.length) return null
    if (type === "IDAT") idatParts.push(data.subarray(start, end))
    if (type === "IEND") break
    offset = end + 4
  }
  if (idatParts.length === 0) return null
  const idat = new Uint8Array(idatParts.reduce((sum, part) => sum + part.length, 0))
  let cursor = 0
  for (const part of idatParts) {
    idat.set(part, cursor)
    cursor += part.length
  }
  const pixels = decodeRgba(width, height, idat)
  return pixels ? { width, height, data: pixels } : null
}

/** Стабильный 128-битный (4×32) некриптографический хэш для локальных ключей. */
function stableHashHex(bytes: Uint8Array): string {
  const seeds = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b]
  const hashes = seeds.map((seed) => {
    let hash = seed >>> 0
    for (let i = 0; i < bytes.length; i++) {
      hash ^= bytes[i]
      hash = Math.imul(hash, 0x01000193) >>> 0
    }
    return hash.toString(16).padStart(8, "0")
  })
  return hashes.join("")
}

export function skinTextureKey(data: Uint8Array): string | null {
  const png = decodeSkinTexture(data)
  if (!png) return null
  const pixels = normalizedPixels(png)
  // Сравниваем только используемые грани развёртки: служебные/неиспользуемые
  // пиксели и PNG-метаданные Minecraft может менять при загрузке на сервер.
  const visible = new Uint8Array(pixels.length)
  const faces = [
    [8, 0, 24, 8], [0, 8, 32, 16], [40, 0, 56, 8], [32, 8, 64, 16],
    [4, 16, 12, 20], [0, 20, 16, 32], [20, 16, 36, 20], [16, 20, 40, 32],
    [44, 16, 52, 20], [40, 20, 56, 32], [4, 32, 12, 36], [0, 36, 16, 48],
    [20, 32, 36, 36], [16, 36, 40, 48], [44, 32, 52, 36], [40, 36, 56, 48],
    [4, 48, 12, 52], [0, 52, 16, 64], [20, 48, 28, 52], [16, 52, 32, 64],
    [36, 48, 44, 52], [32, 52, 48, 64], [52, 48, 60, 52], [48, 52, 64, 64],
  ]
  for (const [x1, y1, x2, y2] of faces) {
    for (let y = y1; y < y2; y++) {
      visible.set(pixels.subarray((y * 64 + x1) * 4, (y * 64 + x2) * 4), (y * 64 + x1) * 4)
    }
  }
  // Цвет невидимого пикселя не меняет текстуру.
  for (let i = 0; i < visible.length; i += 4) {
    if (visible[i + 3] === 0) visible.fill(0, i, i + 3)
  }
  return stableHashHex(visible)
}

/** Развёртка старых 64×32 и прозрачность базового слоя по правилам Minecraft. */
function normalizedPixels(png: SkinTexture): Uint8Array {
  const pixels = new Uint8Array(64 * 64 * 4)
  pixels.set(png.data)
  if (png.height === 32) {
    const mirrors = [
      [4, 16, 20, 48, 4, 4], [8, 16, 24, 48, 4, 4],
      [0, 20, 24, 52, 4, 12], [4, 20, 20, 52, 4, 12],
      [8, 20, 16, 52, 4, 12], [12, 20, 28, 52, 4, 12],
      [44, 16, 36, 48, 4, 4], [48, 16, 40, 48, 4, 4],
      [40, 20, 40, 52, 4, 12], [44, 20, 36, 52, 4, 12],
      [48, 20, 32, 52, 4, 12], [52, 20, 44, 52, 4, 12],
    ]
    for (const [sx, sy, dx, dy, w, h] of mirrors) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const source = ((sy + y) * 64 + sx + w - x - 1) * 4
        pixels.set(pixels.subarray(source, source + 4), ((dy + y) * 64 + dx + x) * 4)
      }
    }
    // Старые скины без alpha заполняли фон шляпы непрозрачным цветом.
    let opaqueOverlay = true
    for (let y = 0; y < 32; y++) for (let x = 32; x < 64; x++) {
      if (pixels[(y * 64 + x) * 4 + 3] < 128) opaqueOverlay = false
    }
    if (opaqueOverlay) for (let y = 0; y < 32; y++) for (let x = 32; x < 64; x++) pixels[(y * 64 + x) * 4 + 3] = 0
  }
  for (const [x1, y1, x2, y2] of [[0, 0, 32, 16], [0, 16, 64, 32], [16, 48, 48, 64]]) {
    for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) pixels[(y * 64 + x) * 4 + 3] = 255
  }
  return pixels
}

export function detectSkinVariant(data: Uint8Array): "classic" | "slim" {
  const png = decodeSkinTexture(data)
  if (!png || png.height === 32) return "classic"
  for (let y = 20; y < 32; y++) {
    for (let x = 54; x < 56; x++) {
      if (png.data[(y * 64 + x) * 4 + 3] !== 0) return "classic"
    }
  }
  return "slim"
}
