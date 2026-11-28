import { NextResponse } from "next/server"

export async function GET() {
  try {
    const res = await fetch("https://api.github.com/repos/XneonTeam/Xneon-Launcher/releases/latest", {
      headers: { "User-Agent": "xnlauncher-site" },
      next: { revalidate: 3600 },
    })

    if (res.ok) {
      const data = await res.json()
      return NextResponse.json(data)
    }
  } catch {
    // ignore fetch error
  }

  // Fallback release data
  return NextResponse.json({
    tag_name: "v1.0.8",
    assets: [
      {
        name: "xneon-launcher-1.0.8-win-x64.exe",
        size: 45974786,
        browser_download_url: "https://github.com/XneonTeam/Xneon-Launcher/releases/download/v1.0.8/xneon-launcher-1.0.8-win-x64.exe",
      },
    ],
  })
}
