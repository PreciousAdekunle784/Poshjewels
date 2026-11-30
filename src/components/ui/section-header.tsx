import Link from "next/link";
import { ArrowIcon } from "./icons";

/**
 * Section title in campaign capitals with a small eyebrow and an optional "view all" link.
 * `align="center"` is used for product sections (the link then sits beneath the grid, see ViewAll).
 */
export function SectionHeader({
  id,
  eyebrow,
  title,
  href,
  linkLabel,
  tone = "dark",
  align = "left",
}: {
  id?: string;
  eyebrow?: string;
  title: React.ReactNode;
  href?: string;
  linkLabel?: string;
  tone?: "dark" | "light";
  align?: "left" | "center";
}) {
  const muted = tone === "light" ? "text-gold" : "text-stone";
  if (align === "center") {
    return (
      <div className="mb-8 text-center lg:mb-11">
        {eyebrow && <p className={`eyebrow ${muted}`}>{eyebrow}</p>}
        <h2 id={id} className="caps t-section mt-2.5">
          {title}
        </h2>
        {href && (
          <Link href={href} className="link-arrow mt-4">
            {linkLabel ?? "View all"} <ArrowIcon size={14} />
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="mb-8 flex items-end justify-between gap-6 lg:mb-11">
      <div>
        {eyebrow && <p className={`eyebrow ${muted}`}>{eyebrow}</p>}
        <h2 id={id} className="caps t-section mt-2.5">
          {title}
        </h2>
      </div>
      {href && (
        <Link href={href} className="link-arrow mb-1.5 shrink-0">
          {linkLabel ?? "View all"} <ArrowIcon size={14} />
        </Link>
      )}
    </div>
  );
}

/** Centred outlined "view all" button beneath a product grid. */
export function ViewAll({ href, label }: { href: string; label: string }) {
  return (
    <div className="mt-10 flex justify-center lg:mt-12">
      <Link href={href} className="btn btn-outline min-w-[240px]">
        {label}
        <ArrowIcon size={14} />
      </Link>
    </div>
  );
}

/** Renders "*word*" in italic, for editorial headlines kept in content files. */
export function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? <em key={i}>{part.slice(1, -1)}</em> : <span key={i}>{part}</span>,
      )}
    </>
  );
}
