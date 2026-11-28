"use client";

import { Children, isValidElement, useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { ImageLightbox } from "@/components/ImageLightbox";

/**
 * Тело статьи. Блоки повторяют Mojang articleGridA:
 * - article-text: абзацы и rich text;
 * - article-media figure: картинка + подпись (Markdown: ![alt](url "подпись"));
 * - blockquote: outlined-бокс цитаты.
 * HTML санитизируется (защита от XSS).
 * Клик по figure-картинке (или Enter на ней) открывает лайтбокс с зумом;
 * инлайновые эмодзи в зум не уходят.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ImgFigure({ src, alt, title }: any) {
  // Discord-эмоджи заливаются в папку emoji/ и рендерятся инлайном,
  // а не figure-блоком (иначе каждая эмодзи ломала бы поток текста).
  if (typeof src === "string" && /\/emoji\//.test(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="md-emoji"
        src={src}
        alt={typeof alt === "string" ? alt : ""}
        width={22}
        height={22}
        loading="lazy"
      />
    );
  }
  return (
    <figure className="article-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="md-zoomable"
        src={typeof src === "string" ? src : ""}
        alt={typeof alt === "string" ? alt : ""}
        loading="lazy"
        role="button"
        tabIndex={0}
        aria-label="Открыть изображение"
        title="Нажмите, чтобы рассмотреть поближе"
      />
      {title ? <figcaption>{title}</figcaption> : null}
    </figure>
  );
}

export function ArticleMarkdown({ content }: { content: string }) {
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);

  const openZoom = useCallback((img: HTMLImageElement) => {
    if (img.classList.contains("md-emoji")) return;
    setZoom({ src: img.currentSrc || img.src, alt: img.alt });
  }, []);

  // Делегирование кликов/клавиш — ImgFigure приходит из react-markdown,
  // поэтому логику вешаем один раз на контейнер.
  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target;
    if (target instanceof HTMLImageElement) {
      openZoom(target);
      return;
    }
    if (target instanceof Element) {
      const figImg = target.closest("figure.article-figure")?.querySelector("img");
      if (figImg instanceof HTMLImageElement) openZoom(figImg);
    }
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target;
    if (target instanceof HTMLImageElement && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openZoom(target);
    }
  };

  return (
    <div className="article-body" onClick={onClick} onKeyDown={onKeyDown}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          // Параграф с медиа не оборачиваем в <p>:
          // <p><figure> — невалидный HTML и hydration-mismatch.
          // react-markdown передаёт в p неразрешённый компонент картинки,
          // поэтому сравниваем по ссылке на ImgFigure, а не по "figure".
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          p: ({ children, ...rest }: any) => {
            const { node, ...pProps } = rest;
            void node;
            const kids = Children.toArray(children);
            const hasMedia = kids.some((k) => {
              if (!isValidElement(k)) return false;
              if (k.type === "figure" || k.type === "img") return true;
              if (k.type !== ImgFigure) return false;
              // Инлайновые эмоджи — не медиа-блок.
              const src = (k.props as { src?: unknown } | null)?.src;
              return !(typeof src === "string" && /\/emoji\//.test(src));
            });
            if (hasMedia) {
              return <div className="md-media-wrap" {...pProps}>{children}</div>;
            }
            return <p {...pProps}>{children}</p>;
          },
          img: ImgFigure,
        }}
      >
        {content}
      </ReactMarkdown>
      {zoom ? (
        <ImageLightbox src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />
      ) : null}
    </div>
  );
}
