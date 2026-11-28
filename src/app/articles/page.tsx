import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  CategoryPills,
  NewsCard,
  NewsPagination,
  SortSelect,
} from "@/components/ArticleCard";
import { listCategories, listPublishedArticles } from "@/lib/articles";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Новости — Xneon Launcher",
  description:
    "Новости Xneon Launcher: обновления лаунчера, релизы Minecraft, руководства и события community-серверов.",
};

const PER_PAGE = 12;

interface SearchParams {
  category?: string;
  page?: string;
  sort?: string;
}

/** Лента как в лаунчере: плотная uniform-сетка карточек, тулбар, пагинация. */
export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const category = sp.category?.trim() || undefined;
  const sort: "new" | "old" = sp.sort === "old" ? "old" : "new";
  const page = Math.max(1, Number(sp.page) || 1);

  const [categories, gridRes] = await Promise.all([
    listCategories(),
    listPublishedArticles({ category, page, perPage: PER_PAGE, order: sort }),
  ]);

  return (
    <>
      <Navbar />
      <main className="mc-page">
        <div className="mc-shell">
          <div className="mc-toolbar">
            <CategoryPills categories={categories} category={category} sort={sort} />
            <SortSelect sort={sort} category={category} />
          </div>

          {gridRes.total === 0 ? (
            <div className="mc-empty">
              <p className="mc-empty-title">Новостей пока нет</p>
              <p className="mc-empty-text">Попробуйте другую категорию.</p>
              <Link href="/articles" className="mc-btn">
                Показать все новости
              </Link>
            </div>
          ) : (
            <>
              <div className="mc-grid">
                {gridRes.items.map((a) => (
                  <NewsCard key={a.id} article={a} />
                ))}
              </div>
              <NewsPagination
                category={category}
                sort={sort}
                page={page}
                totalPages={gridRes.totalPages}
              />
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
