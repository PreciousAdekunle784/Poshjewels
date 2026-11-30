"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageAsset } from "@/lib/commerce/types";
import { BrandImage } from "@/components/ui/brand-image";

/** Swipeable on phones (with a position indicator), stacked large on desktop. */
export function ProductGallery({ images, title }: { images: ImageAsset[]; title: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = list.current;
    if (!el || images.length < 2) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("li").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, [images.length]);

  return (
    <div className="relative">
      <ul ref={list} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto lg:grid lg:grid-cols-1 lg:gap-3 lg:overflow-visible" aria-label={`${title} images`}>
        {images.map((img, i) => (
          <li key={i} data-index={i} className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-raised">
            <BrandImage asset={img} sizes="(min-width:1024px) 55vw, 100vw" priority={i === 0} className={i === 0 ? "hero-media" : ""} />
          </li>
        ))}
      </ul>
      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden" aria-hidden>
          {images.map((_, i) => (
            <span key={i} className={`h-[3px] rounded-full transition-all duration-500 ${i === active ? "w-6 bg-ground" : "w-3 bg-ground/55"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
