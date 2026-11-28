import Link from "next/link";
import { ArrowIcon } from "./icons";

/** Section title in Cormorant with a small eyebrow, and an optional "view all" link aligned right. */
export function SectionHeader({ id, eyebrow, title, href, linkLabel, tone = "dark" }: { id?: string; eyebrow?: string; title: React.ReactNode; href?: string; linkLabel?: string; tone?: "dark" | "light" }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6 lg:mb-11">
      <div>
        {eyebrow && <p className={`eyebrow ${tone === "light" ? "text-gold" : "text-stone"}`}>{eyebrow}</p>}
        <h2 id={id} className="display t-section mt-2">
          {title}
        </h2>
      </div>
      {href && (
        <Link href={href} className="link-arrow mb-1.5 shrink-0">
          {linkLabel ?? "View all"} <ArrowIcon size={15} />
        </Link>
      )}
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
