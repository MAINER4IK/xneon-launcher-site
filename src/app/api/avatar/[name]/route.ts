import sharp from "sharp"
import { DEMO_SKIN_BASE64 } from "@/launcher-demo/xn-mock/demo-skins"

export const runtime = "nodejs"

type Textures = { SKIN?: { url?: string } }
const allowedTextureHosts = new Set(["textures.minecraft.net", "skinsystem.ely.by", "skins.ely.by", "skins.xneon.org", "texture.laby.net"])

async function request(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(4000), cache: "no-store" })
}

async function getTextures(name: string, type: string, uuid: string): Promise<Textures | null> {
  if (type === "elyby") {
    const response = await request(`https://skinsystem.ely.by/textures/${encodeURIComponent(name)}`)
    return response.ok ? await response.json() as Textures : null
  }
  const xn = type === "xnskins" || type === "xneon"
  let id = uuid.replace(/-/g, "")
  if (!/^[a-f\d]{32}$/i.test(id)) id = ""
  if (!id) {
    const response = xn
      ? await request("https://skins.xneon.org/api/profiles/minecraft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify([name]) })
      : await request(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`)
    if (!response.ok) return null
    const profile = await response.json()
    id = xn ? profile?.[0]?.id : profile?.id
    if (typeof id !== "string" || !/^[a-f\d]{32}$/i.test(id)) return null
  }
  const host = xn ? "https://skins.xneon.org" : "https://sessionserver.mojang.com"
  const response = await request(`${host}/sessionserver/session/minecraft/profile/${id}`.replace("sessionserver.mojang.com/sessionserver/", "sessionserver.mojang.com/"))
  if (!response.ok) return null
  const profile = await response.json() as { properties?: Array<{ name: string; value: string }> }
  const encoded = profile.properties?.find(item => item.name === "textures")?.value
  if (!encoded || encoded.length > 16384) return null
  return (JSON.parse(Buffer.from(encoded, "base64").toString("utf8")) as { textures?: Textures }).textures ?? null
}

async function skinBuffer(name: string, type: string, uuid: string): Promise<Buffer> {
  const demo: Record<string, keyof typeof DEMO_SKIN_BASE64> = { mainer4ik: "mainer", mainerely: "alex", xneonplayer: "steve", steve: "steve", alex: "alex" }
  const key = demo[name.toLowerCase()]
  if (key) return Buffer.from(DEMO_SKIN_BASE64[key], "base64")
  if (type === "offline") return Buffer.from(DEMO_SKIN_BASE64.steve, "base64")
  try {
    const textures = await getTextures(name, type, uuid)
    const url = new URL(textures?.SKIN?.url ?? "")
    if (!allowedTextureHosts.has(url.hostname.toLowerCase()) || !["http:", "https:"].includes(url.protocol) || url.port || url.username || url.password) throw new Error("Unsupported texture")
    url.protocol = "https:"
    const response = await request(url.toString())
    if (!response.ok || Number(response.headers.get("content-length") || 0) > 2_000_000) throw new Error("Texture unavailable")
    const bytes = Buffer.from(await response.arrayBuffer())
    if (bytes.length > 2_000_000) throw new Error("Texture too large")
    return bytes
  } catch {
    return Buffer.from(DEMO_SKIN_BASE64.steve, "base64")
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  if (!/^[a-zA-Z0-9_]{1,32}$/.test(name)) return new Response("Invalid username", { status: 400 })
  const query = new URL(request.url).searchParams
  const skin = await skinBuffer(name, query.get("type") ?? "", query.get("uuid") ?? "")
  async function render(input: Buffer) {
    const image = sharp(input, { limitInputPixels: 4_194_304 })
    const metadata = await image.metadata()
    if (!metadata.width || !metadata.height || metadata.width < 48 || metadata.height < 16) throw new Error("Invalid skin")
    const base = await sharp(input).extract({ left: 8, top: 8, width: 8, height: 8 }).png().toBuffer()
    const overlay = await sharp(input).extract({ left: 40, top: 8, width: 8, height: 8 }).png().toBuffer()
    const head = await sharp(base).composite([{ input: overlay, blend: "over" }]).png().toBuffer()
    return sharp(head).resize(64, 64, { kernel: "nearest" }).png().toBuffer()
  }
  let png: Buffer
  try { png = await render(skin) } catch { png = await render(Buffer.from(DEMO_SKIN_BASE64.steve, "base64")) }
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } })
}
