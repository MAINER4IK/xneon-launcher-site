import { NextResponse } from "next/server"

/**
 * Прокси к CurseForge API для демо-версии лаунчера.
 *
 * В приложении запросы уходят из main-процесса с ключом API. Ключ нельзя
 * отдавать в браузер, поэтому каталог модов в демо работает через сервер сайта:
 * маршрут повторяет те же самые вызовы (`/v1/mods/search`, `/v1/mods/{id}`,
 * `/v1/mods/{id}/files`), а маппинг в типы лаунчера делает клиент.
 */
const CURSEFORGE_API = "https://api.curseforge.com/v1"

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const search = new URL(request.url).search
  const apiKey = process.env.CF_API_KEY || "$2a$10$bL4bIL5pUWqfcO7KQtnMReakwtfHbNKh6v1uTpKlzhwoueEJQnPnm"
  // Клиент присылает путь так же, как он выглядит у CurseForge (`/v1/mods/search`).
  // Префикс уже есть в базовом адресе, поэтому второй `/v1` давал 404.
  const upstreamPath = path[0] === "v1" ? path.slice(1) : path

  try {
    const response = await fetch(`${CURSEFORGE_API}/${upstreamPath.join("/")}${search}`, {
      headers: { Accept: "application/json", "x-api-key": apiKey },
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
