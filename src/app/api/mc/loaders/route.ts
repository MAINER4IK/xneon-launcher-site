import { NextRequest, NextResponse } from "next/server"

// Cache builds by loader:mcVersion
const loaderCache = new Map<string, { data: any; expiresAt: number }>()

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const loader = searchParams.get("loader")?.toLowerCase() || ""
  const mcVersion = searchParams.get("mcVersion") || ""

  if (!loader || !mcVersion) {
    return NextResponse.json({ error: "Missing loader or mcVersion parameter" }, { status: 400 })
  }

  const cacheKey = `${loader}:${mcVersion}`
  const now = Date.now()
  const cached = loaderCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return NextResponse.json(cached.data)
  }

  try {
    let versions: Array<{ version: string; stable: boolean }> = []
    let recommended: string | null = null

    if (loader === "fabric") {
      const res = await fetch(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mcVersion)}`, {
        next: { revalidate: 600 },
      })
      if (res.ok) {
        const data = (await res.json()) as Array<{ loader: { version: string; stable?: boolean } }>
        versions = data.map((item) => ({
          version: item.loader.version,
          stable: item.loader.stable ?? !item.loader.version.includes("-"),
        }))
        recommended = versions[0]?.version || null
      }
    } else if (loader === "quilt") {
      const res = await fetch(`https://meta.quiltmc.org/v3/versions/loader/${encodeURIComponent(mcVersion)}`, {
        next: { revalidate: 600 },
      })
      if (res.ok) {
        const data = (await res.json()) as Array<{ loader: { version: string } }>
        if (Array.isArray(data)) {
          versions = data.map((item) => ({
            version: item.loader.version,
            stable: !item.loader.version.includes("-beta") && !item.loader.version.includes("-pre"),
          }))
          const firstStable = versions.find((v) => v.stable)
          recommended = firstStable?.version || versions[0]?.version || null
        }
      }
    } else if (loader === "forge") {
      const res = await fetch("https://meta.prismlauncher.org/v1/net.minecraftforge/index.json", {
        cache: "no-store",
      })
      if (res.ok) {
        const data = (await res.json()) as {
          versions: Array<{
            version: string
            recommended?: boolean
            requires?: Array<{ uid: string; equals?: string }>
          }>
        }
        const matching = data.versions?.filter((v) =>
          v.requires?.some((r) => r.uid === "net.minecraft" && r.equals === mcVersion)
        ) || []
        versions = matching.map((v) => ({
          version: v.version,
          stable: true,
        }))
        const rec = matching.find((v) => v.recommended)
        recommended = rec?.version || versions[0]?.version || null
      }
    } else if (loader === "neoforge") {
      const res = await fetch("https://meta.prismlauncher.org/v1/net.neoforged/index.json", {
        next: { revalidate: 600 },
      })
      if (res.ok) {
        const data = (await res.json()) as {
          versions: Array<{
            version: string
            requires?: Array<{ uid: string; equals?: string }>
          }>
        }
        const matching = data.versions?.filter((v) =>
          v.requires?.some((r) => r.uid === "net.minecraft" && r.equals === mcVersion)
        ) || []
        versions = matching.map((v) => ({
          version: v.version,
          stable: !v.version.includes("-beta"),
        }))
        recommended = versions[0]?.version || null
      }
    } else if (loader === "liteloader") {
      const res = await fetch("https://meta.prismlauncher.org/v1/com.mumfrey.liteloader/index.json", {
        next: { revalidate: 600 },
      })
      if (res.ok) {
        const data = (await res.json()) as {
          versions: Array<{
            version: string
            requires?: Array<{ uid: string; equals?: string }>
          }>
        }
        const matching = data.versions?.filter((v) =>
          v.requires?.some((r) => r.uid === "net.minecraft" && r.equals === mcVersion)
        ) || []
        versions = matching.map((v) => ({
          version: v.version,
          stable: true,
        }))
        recommended = versions[0]?.version || null
      }
    }

    const payload = { versions, recommended }
    loaderCache.set(cacheKey, { data: payload, expiresAt: now + 10 * 60 * 1000 })

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
    })
  } catch (error) {
    console.error(`Failed to load loader versions for ${loader} ${mcVersion}:`, error)
    return NextResponse.json({ versions: [], recommended: null })
  }
}
