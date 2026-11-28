"use client";

import { useState } from "react";
import { ImageLightbox } from "@/components/ImageLightbox";

/**
 * Картинка с просмотром поближе: клик/Enter открывает лайтбокс с зумом.
 * Используется для hero-обложки статьи (контентные картинки зумятся
 * через делегирование в Markdown).
 */
export function ZoomableImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={className}
        src={src}
        alt={alt}
        role="button"
        tabIndex={0}
        aria-label="Открыть изображение"
        title="Нажмите, чтобы рассмотреть поближе"
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      />
      {open ? <ImageLightbox src={src} alt={alt} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
