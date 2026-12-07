import { NextResponse } from "next/server"

/** Релиз, который сайт предлагает скачать: последний опубликованный, включая pre-release. */
const RELEASES_API = "https://api.github.com/repos/XneonTeam/Xneon-Launcher/releases?per_page=10"
const RELEASE_BASE = "https://github.com/XneonTeam/Xneon-Launcher/releases/download"

type GithubAsset = {
  name: string
  size: number
  browser_download_url: string
}

type GithubRelease = {
  tag_name?: string
  draft?: boolean
  prerelease?: boolean
  published_at?: string
  created_at?: string
  assets?: GithubAsset[]
}

function isNewer(candidate: GithubRelease, current: GithubRelease): boolean {
  const time = (release: GithubRelease) => Date.parse(release.published_at || release.created_at || "") || 0
  return time(candidate) > time(current)
}

export async function GET() {
  try {
    // `/releases/latest` отдаёт только стабильные релизы и пропускает pre-release.
    // Список релизов идёт от новых к старым, поэтому берём первый не черновик:
    // так на сайте оказывается и beta/pre, и следующий stable.
    const res = await fetch(RELEASES_API, {
      headers: { "User-Agent": "xnlauncher-site", Accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    })

    if (res.ok) {
      const data = (await res.json()) as GithubRelease[]
      if (Array.isArray(data)) {
        let release: GithubRelease | null = null
        for (const item of data) {
          if (!item || item.draft) continue
          if (!release || isNewer(item, release)) release = item
        }
        if (release?.tag_name) {
          return NextResponse.json({
            ...release,
            assets: Array.isArray(release.assets) ? release.assets : [],
          })
        }
      }
    }
  } catch {
    // ignore fetch error
  }

  // Fallback release data
  const tag = "v1.0.9-pre1"
  const version = "1.0.9-pre1"
  const asset = (name: string, size: number): GithubAsset => ({
    name,
    size,
    browser_download_url: `${RELEASE_BASE}/${tag}/${name}`,
  })
  return NextResponse.json({
    tag_name: tag,
    assets: [
      asset(`xneon-launcher-${version}-win-x64.exe`, 45994006),
      asset(`xneon-launcher-${version}-win-x64-portable.zip`, 60829934),
      asset(`xneon-launcher-${version}-mac-arm64.dmg`, 35747502),
      asset(`xneon-launcher-${version}-amd64.deb`, 218280808),
      asset(`xneon-launcher-${version}-x86_64.AppImage`, 230496760),
      asset(`xneon-launcher-${version}-x86_64.rpm`, 283246378),
      asset(`xneon-launcher-${version}-x86_64.pacman`, 229696848),
      asset(`xneon-launcher-${version}-x64.tar.xz`, 217899968),
    ],
  })
}
