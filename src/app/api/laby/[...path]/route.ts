import { NextResponse } from "next/server"

/**
 * Прокси к открытому API каталога скинов Laby (`https://laby.net/api/v3`).
 *
 * Лаунчер ходит в Laby из main-процесса именно потому, что API не отдаёт
 * CORS-заголовков. В демо на сайте main-процесса нет, поэтому ту же роль
 * играет этот маршрут — доменный код `@xnlc/skins` остаётся без изменений.
 */
const LABY_API = "https://laby.net/api/v3"

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const search = new URL(request.url).search
  const target = `${LABY_API}/${path.join("/")}${search}`

  try {
    const response = await fetch(target, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      cache: "no-store",
    })

    const contentType = response.headers.get("Content-Type") ?? "application/json"
    const buffer = await response.arrayBuffer()
    return new NextResponse(buffer, {
      status: response.status,
      headers: {
        "Content-Type": contentType,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=86400",
      },
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 })
  }
}
