import Image from "next/image";
import { site } from "@/content/site";

// An uploaded logo (/media/…) is fetched at a fixed small size from the site's own resizer.
const markSource = (src: string) => (src.startsWith("/media/") ? { src: `${src}?w=384`, unoptimized: true } : { src });

/**
 * The brand lock-up from the brand guide: the RS monogram with the POSH JEWELS wordmark in gold.
 * `layout="stack"` sets the name under the mark (as on the brand card); `"responsive"` stacks on
 * phones and sits side by side from desktop up. `mark={false}` shows the wordmark alone.
 */
export function Logo({
  className = "",
  markClassName = "h-9 w-auto",
  mark = true,
  layout = "row",
  tone = "gold",
  src,
}: {
  className?: string;
  markClassName?: string;
  mark?: boolean;
  layout?: "row" | "stack" | "responsive";
  tone?: "gold" | "ink";
  /** Logo mark from Settings; defaults to the brand mark. */
  src?: string;
}) {
  const wrap = layout === "stack" ? "flex-col gap-1" : layout === "responsive" ? "flex-col gap-1 lg:flex-row lg:gap-3" : "flex-row gap-2.5";
  return (
    <span className={`inline-flex items-center ${wrap}`}>
      {mark && (src || site.logo.mark) && <Image {...markSource(src || site.logo.mark)} alt="" width={site.logo.width} height={site.logo.height} priority className={markClassName} />}
      <span className={`wordmark ${tone === "gold" ? "text-gold" : "text-ink"} ${className}`}>{site.name}</span>
    </span>
  );
}
