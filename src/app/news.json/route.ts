import { NextResponse } from "next/server";
import { listPublishedArticles, toNewsJsonEntry } from "@/lib/articles";

export const revalidate = 300;

const CORS = { "Access-Control-Allow-Origin": "*" };

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...CORS,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
    },
  });
}

/**
 * GET /news.json — публичный API в схеме launchercontent.mojang.com/news.json.
 * Только опубликованные записи. Опциональный ?limit= (1..100, по умолчанию 20).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawLimit = Number(url.searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 20;

  const { items } = await listPublishedArticles({ page: 1, perPage: limit });
  const body = { version: 1, entries: items.map(toNewsJsonEntry) };

  return NextResponse.json(body, {
    headers: {
      ...CORS,
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
