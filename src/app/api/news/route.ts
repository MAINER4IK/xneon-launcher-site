import { NextResponse } from "next/server"

const MOJANG_BASE = "https://launchercontent.mojang.com"

export interface MojangNewsImage {
  title?: string
  url?: string
  dimensions?: { width: number; height: number }
}

export interface MojangNewsEntry {
  id: string
  title: string
  tag?: string
  category?: string
  date: string
  text?: string
  readMoreLink?: string
  playPageImage?: MojangNewsImage
  newsPageImage?: MojangNewsImage
  newsType?: string[]
  cardBorder?: boolean
  articleBody?: string
  needsTranslation?: boolean
}

function resolveImageUrl(url?: string): string | undefined {
  if (!url) return undefined
  if (url.startsWith("http://") || url.startsWith("https://")) return url
  return `${MOJANG_BASE}${url}`
}

export async function GET() {
  try {
    const res = await fetch(`${MOJANG_BASE}/v2/news.json`, {
      next: { revalidate: 300 },
    })

    if (!res.ok) {
      return NextResponse.json({ error: `Mojang API error: ${res.status}` }, { status: res.status })
    }

    const data = await res.json()
    const entries: MojangNewsEntry[] = (data.entries || []).map((e: MojangNewsEntry) => ({
      ...e,
      playPageImage: e.playPageImage ? { ...e.playPageImage, url: resolveImageUrl(e.playPageImage.url) } : e.playPageImage,
      newsPageImage: e.newsPageImage ? { ...e.newsPageImage, url: resolveImageUrl(e.newsPageImage.url) } : e.newsPageImage,
    }))

    return NextResponse.json({ entries })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
