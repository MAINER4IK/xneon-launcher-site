import { NextResponse } from "next/server"

/**
 * Прокси к каталогу FTB (`https://api.modpacks.ch/public`) для демо лаунчера.
 *
 * Лаунчер обращается к FTB из main-процесса; в браузере тот же запрос идёт
 * через сервер сайта, чтобы не упираться в CORS.
 */
const FTB_API = "https://api.modpacks.ch/public"

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const search = new URL(request.url).search
  // Клиент присылает путь вместе с `/public/...`; базовый адрес уже содержит
  // этот префикс, поэтому дубликат давал «Invalid endpoint» от api.modpacks.ch.
  const upstreamPath = path[0] === "public" ? path.slice(1) : path
  const target = `${FTB_API}/${upstreamPath.join("/")}${search}`

  try {
    const response = await fetch(target, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })

    const body = await response.text()
    return new NextResponse(body, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 })
  }
}
