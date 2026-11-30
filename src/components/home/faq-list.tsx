import Link from "next/link";
import { ArrowIcon } from "@/components/ui/icons";

type Item = { q: string; a: string; link?: { label: string; href: string } };

/**
 * Accordion of questions, built on <details> so it works without JavaScript and with the keyboard.
 * The shared `name` makes it exclusive (one answer open at a time) where browsers support it, and
 * the height animates via CSS (see `details.accordion` in globals.css).
 */
export function FaqList({ items }: { items: Item[] }) {
  return (
    <div className="border-t border-hairline">
      {items.map((item, i) => (
        <details key={item.q} name="faq" open={i === 0} className="accordion group border-b border-hairline">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
            <span className="font-serif text-[20px] leading-snug lg:text-[23px]">{item.q}</span>
            <span className="relative h-3.5 w-3.5 shrink-0" aria-hidden>
              <span className="absolute left-0 top-1/2 h-px w-3.5 bg-current" />
              <span className="absolute left-1/2 top-0 h-3.5 w-px bg-current transition-transform duration-300 group-open:scale-y-0" />
            </span>
          </summary>
          <div className="max-w-[62ch] pb-6 text-[15px] leading-relaxed text-muted">
            <p>{item.a}</p>
            {item.link && (
              <Link href={item.link.href} className="link-arrow mt-4 text-ink">
                {item.link.label} <ArrowIcon size={13} />
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
