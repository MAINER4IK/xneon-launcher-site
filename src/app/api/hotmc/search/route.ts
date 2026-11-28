import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q") || ""
  const limit = parseInt(searchParams.get("limit") || "8")
  const maxPages = parseInt(searchParams.get("maxPages") || "1")

  if (query.length < 2) {
    return NextResponse.json({ results: [] })
  }

  const params = new URLSearchParams({
    name: query,
    limit: String(limit),
    max_pages: String(maxPages),
  })

  try {
    const res = await fetch(`https://hotmc-parser.vercel.app/servers?${params}`)
    if (!res.ok) {
      return NextResponse.json({ error: `HotMC API error: ${res.status}` }, { status: res.status })
    }
    const data = await res.json()
    const results = (data || []).map((s: any) => ({
      name: s.found_name || s.name || "Unknown",
      ip: s.ip_address || "",
      version: s.core || "",
      playersOnline: parseInt(String(s.players?.split(" ")?.[0] || "0").replace(/\D/g, "")) || 0,
      playersMax: parseInt(String(s.players?.split(" ")?.[2] || "0").replace(/\D/g, "")) || 0,
      avatarUrl: s.avatar_url || s.avatarUrl || null,
      bannerUrl: s.banner_url || s.bannerUrl || null,
      country: s.country || null,
      isOnline: s.status === "online" || s.isOnline === true,
    }))
    return NextResponse.json({ results })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
