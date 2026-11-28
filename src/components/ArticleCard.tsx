"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Avatar from "@radix-ui/react-avatar";
import * as Select from "@radix-ui/react-select";
import * as Separator from "@radix-ui/react-separator";
import { IconArrowLeft, IconArrowRight, IconChevronDown, IconPhotoOff } from "@tabler/icons-react";
import type { Article } from "@/lib/articles";
import { timeAgoRu } from "@/lib/time-ago";

/**
 * Новости сайта — в визуальном языке лаунчера Xneon
 * (C:\xnlauncher, сам лаунчер не тронут):
 * - карточка: rounded-2xl, border, tag bg-primary/15, заголовок sm semibold,
 *   анонс xs muted, футер дата + ссылка «Читать»;
 * - контролы: rounded-xl bg-muted/50 border, h-[42px];
 * - активный пункт: bg-primary/15 border-primary/25.
 * Интерактив на Radix: Select (сортировка), Avatar (автор), Separator.
 * Категории — серверные ссылки (SEO / без JS).
 */

function newsHref(category: string | undefined, sort: "new" | "old", page: number): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (sort === "old") params.set("sort", "old");
  if (page > 1) params.set("page", String(page));
  const s = params.toString();
  return `/articles${s ? `?${s}` : ""}`;
}

export function AuthorAvatar({ name, src, className = "" }: { name: string; src?: string | null; className?: string }) {
  const initial = (name.trim().charAt(0) || "X").toUpperCase();
  return (
    <Avatar.Root className={`mc-avatar ${className}`} title={name}>
      {src ? <Avatar.Image src={src} alt={name} className="h-full w-full object-cover" /> : null}
      <Avatar.Fallback className="mc-avatar-fallback">{initial}</Avatar.Fallback>
    </Avatar.Root>
  );
}

export function MetaDivider({ className = "" }: { className?: string }) {
  return <Separator.Root decorative orientation="horizontal" className={`mc-divider ${className}`} />;
}

/** Относительное время: метка Latent (SSR/гидратация могут различаться на секунду). */
function TimeAgo({ iso, className = "" }: { iso: string | null | undefined; className?: string }) {
  return (
    <span className={className} suppressHydrationWarning>
      {timeAgoRu(iso)}
    </span>
  );
}

/** Сортировка как Select лаунчера: h-[42px] rounded-xl bg-muted/50. */
export function SortSelect({ sort, category }: { sort: "new" | "old"; category?: string }) {
  const router = useRouter();
  return (
    <Select.Root
      value={sort}
      onValueChange={(value) => {
        if (value === "new" || value === "old") router.push(newsHref(category, value, 1));
      }}
    >
      <Select.Trigger className="mc-select-trigger" aria-label="Сортировка новостей">
        <Select.Value />
        <Select.Icon className="mc-select-icon">
          <IconChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="mc-select-content" position="popper" sideOffset={8}>
          <Select.Viewport className="mc-select-viewport">
            <Select.Item value="new" className="mc-select-item">
              <Select.ItemText>Сначала новые</Select.ItemText>
            </Select.Item>
            <Select.Item value="old" className="mc-select-item">
              <Select.ItemText>Сначала старые</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

/** Категории-пилюли; активная — как активная строка в лаунчере. */
export function CategoryPills({
  categories,
  category,
  sort,
}: {
  categories: string[];
  category?: string;
  sort: "new" | "old";
}) {
  return (
    <nav className="mc-pills" aria-label="Категории новостей">
      <Link
        href={newsHref(undefined, sort, 1)}
        className={`mc-pill${!category ? " is-active" : ""}`}
        aria-current={!category ? "page" : undefined}
      >
        Все
      </Link>
      {categories.map((c) => (
        <Link
          key={c}
          href={newsHref(c, sort, 1)}
          className={`mc-pill${category === c ? " is-active" : ""}`}
          aria-current={category === c ? "page" : undefined}
        >
          {c}
        </Link>
      ))}
    </nav>
  );
}

/** Карточка новости как NewsCard лаунчера: uniform, плотная, без hero. */
export function NewsCard({ article }: { article: Article }) {
  const cover = article.cover_preview_url || article.cover_image_url;
  return (
    <Link href={`/articles/${article.slug}`} className="mc-card">
      <span className="mc-card-media">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={article.title} loading="lazy" decoding="async" />
        ) : (
          <span className="mc-card-placeholder">
            <IconPhotoOff className="mc-card-placeholder-icon" size={30} strokeWidth={1.6} aria-hidden="true" />
            <span className="mc-card-placeholder-text">Изображение отсутствует</span>
          </span>
        )}
      </span>
      <span className="mc-card-body">
        <span className="mc-tag">{article.category}</span>
        <span className="mc-card-title">{article.title}</span>
        {article.excerpt ? <span className="mc-card-text">{article.excerpt}</span> : null}
        <span className="mc-card-foot">
          <TimeAgo iso={article.published_at ?? article.created_at} className="mc-card-date" />
          <span className="mc-card-more">Читать →</span>
        </span>
      </span>
    </Link>
  );
}

/** Пагинация: компактные кнопки как в лаунчере. */
export function NewsPagination({
  category,
  sort,
  page,
  totalPages,
}: {
  category?: string;
  sort: "new" | "old";
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="mc-pagination" aria-label="Страницы новостей">
      {page > 1 ? (
        <Link href={newsHref(category, sort, page - 1)} className="mc-page-btn">
          <IconArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
          Назад
        </Link>
      ) : (
        <span className="mc-page-btn is-disabled" aria-hidden="true">
          <IconArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
          Назад
        </span>
      )}
      <span className="mc-page-info">
        {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={newsHref(category, sort, page + 1)} className="mc-page-btn">
          Далее
          <IconArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      ) : (
        <span className="mc-page-btn is-disabled" aria-hidden="true">
          Далее
          <IconArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
