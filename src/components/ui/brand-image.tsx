"use client";

import Image from "next/image";
import type { ImageAsset, Tone } from "@/lib/commerce/types";
import { loaderFor } from "@/lib/media-loader";

const TONES: Record<Tone, { bg: string; ink: string; rule: string }> = {
  ivory: { bg: "#1d1915", ink: "rgba(243,234,216,0.6)", rule: "rgba(212,175,55,0.4)" },
  sand: { bg: "#221d17", ink: "rgba(243,234,216,0.6)", rule: "rgba(212,175,55,0.35)" },
  charcoal: { bg: "#161310", ink: "rgba(243,234,216,0.6)", rule: "rgba(212,175,55,0.4)" },
  obsidian: { bg: "#100e0c", ink: "rgba(243,234,216,0.6)", rule: "rgba(212,175,55,0.4)" },
};

/**
 * Renders a real photograph when `asset.src` exists (optimised and lazy-loaded by next/image),
 * otherwise a clearly marked temporary placeholder that shows the shot brief.
 * The parent sets the frame (position + size); this always fills it with object-fit: cover,
 * so photographs are cropped, never stretched.
 */
export function BrandImage({
  asset,
  sizes,
  priority = false,
  fetchPriority,
  compact = false,
  align = "left",
  className = "",
}: {
  asset: ImageAsset;
  sizes: string;
  /** Preload: only for one image that is on screen at the top of the page. */
  priority?: boolean;
  /**
   * "high" for an image that is one of a phone/desktop pair hidden with CSS: it stays lazy, so only
   * the visible one downloads, but that one is fetched first. (Preloading would download both.)
   */
  fetchPriority?: "high";
  /** Smaller placeholder text for thumbnails and product cards. */
  compact?: boolean;
  /** Which side the placeholder's label and brief sit on, to stay clear of overlaid text. */
  align?: "left" | "right";
  className?: string;
}) {
  if (asset.src) {
    return (
      <Image
        src={asset.src}
        alt={asset.alt}
        fill
        sizes={sizes}
        preload={priority}
        fetchPriority={fetchPriority}
        loader={loaderFor(asset.src)}
        className={`object-cover ${className}`}
        style={asset.position ? { objectPosition: asset.position } : undefined}
      />
    );
  }
  const tone = TONES[asset.tone ?? "ivory"];
  return (
    <div role="img" aria-label={`${asset.alt} (temporary image)`} className={`absolute inset-0 overflow-hidden ${className}`} style={{ background: tone.bg, color: tone.ink }}>
      <div className="placeholder-art absolute inset-0">
        <span className="absolute inset-2.5 border sm:inset-3" style={{ borderColor: tone.rule }} aria-hidden />
        {compact ? (
          // Cards and thumbnails: everything sits at the bottom, leaving the top corners for labels.
          <span className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
            <span className="mb-1.5 hidden font-serif text-[13px] italic leading-snug sm:line-clamp-2">{asset.brief}</span>
            <span className="label-caps block font-sans">Temporary image</span>
          </span>
        ) : (
          // Large slots: label and brief share one corner — top-right when text is overlaid at the bottom-left.
          <span className={`absolute ${align === "right" ? "right-4 top-4 w-[min(46%,340px)] text-right sm:right-5 sm:top-5" : "inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5"}`}>
            <span className="label-caps block font-sans">Temporary image</span>
            <span className="mt-2 line-clamp-4 block font-serif text-[14px] italic leading-snug sm:text-[16px]">{asset.brief}</span>
            <span className="label-caps mt-2 block font-sans opacity-80">
              {asset.width} × {asset.height}px
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
