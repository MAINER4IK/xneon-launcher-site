import { NextResponse } from "next/server"

const defaultStats = {
  commitCount: 284,
  starsCount: 12,
  license: "GPL-3.0",
}

export async function GET() {
  try {
    const [repoRes, commitsRes] = await Promise.all([
      fetch("https://api.github.com/repos/XneonTeam/Xneon-Launcher", {
        headers: { "User-Agent": "xnlauncher-site" },
        next: { revalidate: 3600 },
      }),
      fetch("https://api.github.com/repos/XneonTeam/Xneon-Launcher/commits?per_page=1", {
        headers: { "User-Agent": "xnlauncher-site" },
        next: { revalidate: 3600 },
      }),
    ])

    if (!repoRes.ok || !commitsRes.ok) {
      return NextResponse.json(defaultStats)
    }

    const repo = await repoRes.json()
    const linkHeader = commitsRes.headers.get("Link")
    let commitCount = defaultStats.commitCount

    if (linkHeader) {
      const match = linkHeader.match(/[?&]page=(\d+)[^>]*>; rel="last"/)
      if (match) {
        commitCount = parseInt(match[1], 10)
      }
    }

    return NextResponse.json({
      commitCount,
      starsCount: repo.stargazers_count ?? defaultStats.starsCount,
      license: repo.license?.spdx_id || repo.license?.name || defaultStats.license,
    })
  } catch {
    return NextResponse.json(defaultStats)
  }
}
