import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArticleMarkdown } from "@/components/Markdown";
import { ZoomableImage } from "@/components/ZoomableImage";
import { AuthorAvatar, MetaDivider, NewsCard } from "@/components/ArticleCard";
import {
  SITE_URL,
  formatRuDate,
  getPublishedArticleBySlug,
  listPublishedArticles,
  listPublishedSlugs,
} from "@/lib/articles";
import { timeAgoRu } from "@/lib/time-ago";

export const revalidate = 300;

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return { title: "Новость не найдена — Xneon Launcher" };
  const url = `${SITE_URL}/articles/${article.slug}`;
  const images = article.cover_image_url && !article.cover_image_url.startsWith("data:")
    ? [{ url: article.cover_image_url, alt: article.title }]
    : [];
  return {
    title: `${article.title} — Xneon Launcher`,
    description: article.excerpt || article.subtitle,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.excerpt || article.subtitle,
      url,
      publishedTime: article.published_at ?? undefined,
      modifiedTime: article.updated_at,
      images,
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.excerpt },
  };
}

/** Статья как панель лаунчера: rounded-2xl border bg-card, tag-пилюля, мета-строка. */
export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) notFound();

  const author = article.author_login || "Xneon Team";
  const cover = article.cover_image_url || article.cover_preview_url;
  // защита от дубля: если обложка уже есть внутри контента, hero не показываем
  const coverInContent = !!cover && article.content.includes(cover);

  const moreRes = await listPublishedArticles({ page: 1, perPage: 4, order: "new" });
  const more = moreRes.items.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <>
      <Navbar />
      <main className="mc-page">
        <div className="mc-shell mc-shell-narrow">
          <Link href="/articles" className="mc-back-row">
            <IconArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
            Все новости
          </Link>

          <article className="mc-article-card">
            <span className="mc-tag">{article.category}</span>
            <h1 className="mc-article-title">{article.title}</h1>
            {article.subtitle ? <p className="mc-article-sub">{article.subtitle}</p> : null}

            <div className="mc-article-meta">
              <AuthorAvatar name={author} src={article.author_avatar_url} />
              <span className="mc-article-author">{author}</span>
              <span className="mc-article-date">
                {formatRuDate(article.published_at ?? article.created_at)}
              </span>
              <span className="mc-article-date">
                {timeAgoRu(article.published_at ?? article.created_at)}
              </span>
            </div>

            <MetaDivider />

            {cover && !coverInContent ? (
              <span className="mc-article-cover">
                <ZoomableImage src={cover} alt={article.title} />
              </span>
            ) : null}

            <ArticleMarkdown content={article.content} />
          </article>

          {more.length ? (
            <section className="mc-more" aria-label="Читайте также">
              <h2 className="mc-more-title">Читайте также</h2>
              <div className="mc-grid mc-grid-3">
                {more.map((a) => (
                  <NewsCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}
