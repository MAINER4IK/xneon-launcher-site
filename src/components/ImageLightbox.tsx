"use client";

import { useEffect, useState } from "react";
import { IconX, IconZoomIn, IconZoomOut } from "@tabler/icons-react";

/**
 * Лайтбокс просмотра изображений статьи:
 * - открывается кликом/Enter по картинке (не по эмодзи),
 * - зум колесом и кнопками, сброс по dblclick,
 * - закрытие: Esc, клик по фону, кнопка ×.
 */
export function ImageLightbox({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const clamp = (v: number) => Math.min(4, Math.max(0.5, v));
  const setZoom = (zoomIn: boolean) =>
    setScale((s) => clamp(zoomIn ? s + 0.2 : s - 0.2));

  return (
    <div
      className="md-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={alt || "Просмотр изображения"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onWheel={(e) => setZoom(e.deltaY < 0)}
    >
      <button type="button" className="md-lightbox-close" aria-label="Закрыть" onClick={onClose}>
        <IconX size={20} strokeWidth={2.2} aria-hidden="true" />
      </button>

      <div className="md-lightbox-tools">
        <button
          type="button"
          aria-label="Уменьшить"
          onClick={() => setScale((s) => clamp(s - 0.25))}
        >
          <IconZoomOut size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Увеличить"
          onClick={() => setScale((s) => clamp(s + 0.25))}
        >
          <IconZoomIn size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <figure
        className="md-lightbox-figure"
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={() => setScale((s) => (s === 1 ? 2 : 1))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} style={{ transform: `scale(${scale})` }} />
        {alt ? <figcaption>{alt}</figcaption> : null}
      </figure>
    </div>
  );
}
