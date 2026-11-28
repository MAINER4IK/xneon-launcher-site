import { NextResponse } from "next/server"

const CURSEFORGE_API = "https://api.curseforge.com/v1"

interface CurseForgeMod {
  id: number
  name: string
  summary: string
  downloadCount: number
  logo: { url: string; thumbnailUrl?: string } | null
  categories: { id: number; name: string }[]
  links: { websiteUrl: string }
  slug: string
  dateModified: string
  dateCreated: string
}

export async function GET(request: Request) {
  const apiKey = process.env.CF_API_KEY || "$2a$10$bL4bIL5pUWqfcO7KQtnMReakwtfHbNKh6v1uTpKlzhwoueEJQnPnm"

  if (!apiKey) {
    return NextResponse.json({ error: "CF_API_KEY not configured" }, { status: 400 })
  }

  const { searchParams } = new URL(request.url)
  const query = searchParams.get("query") || ""
  const page = parseInt(searchParams.get("page") || "0")
  const pageSize = parseInt(searchParams.get("pageSize") || "10")

  const params = new URLSearchParams({
    gameId: "432",
    classId: "4471",
    sortField: "2",
    sortOrder: "desc",
    pageSize: String(pageSize),
    index: String(page * pageSize),
  })
  if (query) params.set("searchFilter", query)

  try {
    const res = await fetch(`${CURSEFORGE_API}/mods/search?${params}`, {
      headers: { "x-api-key": apiKey },
    })

    if (!res.ok) {
      return NextResponse.json({ error: `CurseForge API error: ${res.status}` }, { status: res.status })
    }

    const data = await res.json()

    const normalized = (data.data || []).map((mod: CurseForgeMod) => ({
      id: String(mod.id),
      slug: mod.links?.websiteUrl?.split("/").pop() || String(mod.id),
      name: mod.name,
      summary: mod.summary,
      iconUrl: mod.logo?.url || null,
      downloadCount: mod.downloadCount,
      categories: (mod.categories || []).slice(0, 5).map((c: { name: string }) => c.name),
      websiteUrl: mod.links?.websiteUrl || "",
    }))

    return NextResponse.json({ results: normalized, totalCount: data.pagination?.totalCount || 0 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
