"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/** Swipe left/right on touch screens. Returns handlers to spread on the element. */
export function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      // Only a mostly sideways swipe counts, so scrolling the page still works
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) (dx > 0 ? onPrev : onNext)();
    },
  };
}

export const arrowButtonClass =
  "absolute top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65 transition-colors";

/** Full-screen photo viewer: arrows, swipe, keyboard, counter and thumbnails. */
export default function PhotoViewer({
  photos,
  index,
  onIndexChange,
  onClose,
  alt = "",
}: {
  photos: string[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  alt?: string;
}) {
  const count = photos.length;
  const prev = () => onIndexChange((index - 1 + count) % count);
  const next = () => onIndexChange((index + 1) % count);
  const swipe = useSwipe(prev, next);
  const thumbs = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onIndexChange((index - 1 + count) % count);
      else if (e.key === "ArrowRight") onIndexChange((index + 1) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onClose, onIndexChange]);

  // Stop the page behind from scrolling while the viewer is open
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, []);

  // Keep the current thumbnail in view
  useEffect(() => {
    thumbs.current?.children[index]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index]);

  if (!count) return null;

  return (
    <div
      className="fixed inset-0 z-50 h-[100dvh] bg-black/95 flex flex-col overscroll-contain select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Photos"
    >
      <div className="flex items-center justify-between px-4 py-3 text-white/90 text-sm">
        <span>
          {index + 1} / {count}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photos"
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="relative flex-1 min-h-0 flex items-center justify-center px-2 sm:px-16"
        onClick={(e) => e.target === e.currentTarget && onClose()}
        {...swipe}
      >
        <img src={photos[index]} alt={alt} className="max-w-full max-h-full object-contain" draggable={false} />
        {count > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Previous photo" className={`${arrowButtonClass} left-2 sm:left-4`}>
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button type="button" onClick={next} aria-label="Next photo" className={`${arrowButtonClass} right-2 sm:right-4`}>
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div ref={thumbs} className="flex gap-2 px-3 py-3 overflow-x-auto justify-start sm:justify-center">
          {photos.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => onIndexChange(i)}
              aria-label={`Photo ${i + 1}`}
              className={`shrink-0 w-16 h-12 sm:w-20 sm:h-14 rounded overflow-hidden border-2 ${
                i === index ? "border-white" : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
