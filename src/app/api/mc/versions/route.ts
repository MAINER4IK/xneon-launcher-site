import { NextResponse } from "next/server"

interface MojangVersionItem {
  id: string
  type: "release" | "snapshot" | "old_beta" | "old_alpha"
  url: string
  time: string
  releaseTime: string
}

interface MojangManifest {
  latest: { release: string; snapshot: string }
  versions: MojangVersionItem[]
}

// Memory cache with 10-minute TTL to keep client snappy
let cache: { data: any; expiresAt: number } | null = null

export async function GET() {
  const now = Date.now()
  if (cache && cache.expiresAt > now) {
    return NextResponse.json(cache.data, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
    })
  }

  try {
    // Fetch real Mojang manifest, Fabric, Forge, LiteLoader, NeoForge, Quilt, Paper, Purpur concurrently
    const [mojangRes, fabricRes, forgeRes, neoforgeRes, quiltRes, liteloaderRes, paperRes, purpurRes] =
      await Promise.allSettled([
        fetch("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json", { next: { revalidate: 600 } }),
        fetch("https://meta.fabricmc.net/v2/versions/game", { next: { revalidate: 600 } }),
        fetch("https://meta.prismlauncher.org/v1/net.minecraftforge/index.json", { cache: "no-store" }),
        fetch("https://meta.prismlauncher.org/v1/net.neoforged/index.json", { next: { revalidate: 600 } }),
        fetch("https://meta.quiltmc.org/v3/versions/game", { next: { revalidate: 600 } }),
        fetch("https://meta.prismlauncher.org/v1/com.mumfrey.liteloader/index.json", { next: { revalidate: 600 } }),
        fetch("https://fill.papermc.io/v3/projects/paper", { next: { revalidate: 600 } }),
        fetch("https://api.purpurmc.org/v2/purpur", { next: { revalidate: 600 } }),
      ])

    let minecraftVersions: Array<{ version: string; stable: boolean; type: string }> = []
    let latestRelease = "1.21.4"

    if (mojangRes.status === "fulfilled" && mojangRes.value.ok) {
      const mojangData = (await mojangRes.value.json()) as MojangManifest
      latestRelease = mojangData.latest?.release || latestRelease
      minecraftVersions = (mojangData.versions || []).map((v) => ({
        version: v.id,
        stable: v.type === "release",
        type: v.type,
      }))
    }

    // Fabric supported
    let fabricSupported: string[] = []
    if (fabricRes.status === "fulfilled" && fabricRes.value.ok) {
      const data = (await fabricRes.value.json()) as Array<{ version: string }>
      fabricSupported = data.map((v) => v.version)
    }

    // Forge supported
    let forgeSupported: string[] = []
    if (forgeRes.status === "fulfilled" && forgeRes.value.ok) {
      const data = (await forgeRes.value.json()) as {
        versions: Array<{ requires?: Array<{ uid: string; equals?: string }> }>
      }
      const set = new Set<string>()
      data.versions?.forEach((v) => {
        v.requires?.forEach((r) => {
          if (r.uid === "net.minecraft" && r.equals) set.add(r.equals)
        })
      })
      forgeSupported = Array.from(set)
    }

    // NeoForge supported
    let neoforgeSupported: string[] = []
    if (neoforgeRes.status === "fulfilled" && neoforgeRes.value.ok) {
      const data = (await neoforgeRes.value.json()) as {
        versions: Array<{ requires?: Array<{ uid: string; equals?: string }> }>
      }
      const set = new Set<string>()
      data.versions?.forEach((v) => {
        v.requires?.forEach((r) => {
          if (r.uid === "net.minecraft" && r.equals) set.add(r.equals)
        })
      })
      neoforgeSupported = Array.from(set)
    }

    // Quilt supported
    let quiltSupported: string[] = []
    if (quiltRes.status === "fulfilled" && quiltRes.value.ok) {
      const data = (await quiltRes.value.json()) as Array<{ version: string }>
      quiltSupported = data.map((v) => v.version)
    }

    // LiteLoader supported
    let liteloaderSupported: string[] = []
    if (liteloaderRes.status === "fulfilled" && liteloaderRes.value.ok) {
      const data = (await liteloaderRes.value.json()) as {
        versions: Array<{ requires?: Array<{ uid: string; equals?: string }> }>
      }
      const set = new Set<string>()
      data.versions?.forEach((v) => {
        v.requires?.forEach((r) => {
          if (r.uid === "net.minecraft" && r.equals) set.add(r.equals)
        })
      })
      liteloaderSupported = Array.from(set)
    }

    // Paper supported
    let paperSupported: string[] = []
    if (paperRes.status === "fulfilled" && paperRes.value.ok) {
      const data = (await paperRes.value.json()) as { versions?: Record<string, string[]> }
      for (const group of Object.values(data.versions || {})) {
        if (Array.isArray(group)) paperSupported.push(...group)
      }
    }

    // Purpur supported
    let purpurSupported: string[] = []
    if (purpurRes.status === "fulfilled" && purpurRes.value.ok) {
      const data = (await purpurRes.value.json()) as { versions?: string[] }
      purpurSupported = Array.isArray(data.versions) ? data.versions : []
    }

    const payload = {
      minecraftVersions,
      latestRelease,
      loaders: {
        fabric: fabricSupported,
        forge: forgeSupported,
        neoforge: neoforgeSupported,
        quilt: quiltSupported,
        liteloader: liteloaderSupported,
        paper: paperSupported,
        purpur: purpurSupported,
      },
    }

    cache = { data: payload, expiresAt: now + 10 * 60 * 1000 }

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
    })
  } catch (error) {
    console.error("Failed to fetch Minecraft version metadata:", error)
    return NextResponse.json({ error: "Failed to load versions" }, { status: 500 })
  }
}
