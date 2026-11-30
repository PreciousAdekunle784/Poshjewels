import Link from "next/link";
import type { Department, Product } from "@/lib/commerce/types";
import { site } from "@/content/site";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon, InstagramIcon } from "@/components/ui/icons";
import { Emphasis, SectionHeader, ViewAll } from "@/components/ui/section-header";
import { ProductGrid } from "@/components/product/product-grid";
import { FaqList } from "./faq-list";

/*
 * Homepage art direction
 * ──────────────────────
 * Editorial campaign meets storefront. Campaign capitals in Cormorant for every title; small tracked
 * sans capitals for navigation, labels and buttons; product names and copy in sentence case.
 * Each section has its own composition and ground, alternating so neighbours never share a layout:
 *   hero (photograph | ivory panel) → shop by category (white, three tall cards) →
 *   the Jewel Edit (ivory: words, then photograph and detail) → the Hair Edit (charcoal: photographs,
 *   then words) → new in (white grid) → best sellers (ivory grid) → it's all in the details
 *   (obsidian: words, then portrait and detail) → FAQ (white) → footer (obsidian).
 */

const line = (i: number) => ({ "--i": i }) as React.CSSProperties;

/**
 * A — Hero campaign.
 * Desktop: the campaign photograph across half the width, the headline, copy and two actions on an
 * ivory panel opposite. Phones: a portrait crop with the headline and both actions set on the
 * photograph (so they are in the first screen), the supporting copy beneath.
 */
export function Hero() {
  const { hero } = site;
  return (
    <section aria-label="Introduction">
      {/* Phones and tablets */}
      <div className="lg:hidden">
        <div className="relative h-[min(60svh,580px)] min-h-[380px] overflow-hidden bg-obsidian sm:h-[min(70svh,640px)]">
          <BrandImage asset={hero.mobileImage} sizes="100vw" priority className="hero-media" />
          {/* Legibility shade for the words on the photograph (black only). */}
          <span className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-obsidian/85 via-obsidian/40 to-transparent" aria-hidden />
          <div className="container-lux absolute inset-x-0 bottom-0 pb-5 text-ivory">
            <p className="hero-line eyebrow text-ivory/75" style={line(0)}>
              {hero.eyebrow}
            </p>
            <h1 className="hero-line caps mt-3 text-[clamp(34px,9.4vw,60px)]" style={line(1)}>
              <span className="block">Your style.</span>
              <em className="block">Your statement.</em>
            </h1>
            <div className="hero-line mt-5 grid grid-cols-2 gap-2 sm:flex" style={line(2)}>
              <Link href={hero.primary.href} className="btn btn-light min-h-12 px-3">
                {hero.primary.label}
              </Link>
              <Link href={hero.secondary.href} className="btn btn-outline-light min-h-12 px-3">
                {hero.secondary.label}
              </Link>
            </div>
          </div>
        </div>
        <p className="container-lux pt-5 text-[14.5px] leading-relaxed text-stone">{hero.copy}</p>
      </div>

      {/* Desktop */}
      <div className="hidden min-h-[min(calc(100svh-150px),760px)] grid-cols-2 lg:grid">
        <div className="relative overflow-hidden bg-obsidian">
          <BrandImage asset={hero.image} sizes="50vw" priority className="hero-media" />
        </div>
        <div className="flex items-center bg-ivory">
          <div className="w-full px-12 py-16 xl:px-16">
            <p className="hero-line eyebrow text-stone" style={line(0)}>
              {hero.eyebrow}
            </p>
            <span className="hero-line mt-6 block h-px w-12 bg-gold" style={line(0)} aria-hidden />
            <h1 className="hero-line caps mt-7 text-[clamp(44px,4.8vw,74px)]" style={line(1)}>
              <span className="block">Your style.</span>
              <em className="block">Your statement.</em>
            </h1>
            <p className="hero-line mt-7 max-w-[42ch] text-[16px] leading-relaxed text-charcoal/75" style={line(2)}>
              {hero.copy}
            </p>
            <div className="hero-line mt-10 flex flex-wrap gap-3" style={line(3)}>
              <Link href={hero.primary.href} className="btn btn-dark">
                {hero.primary.label}
                <ArrowIcon size={14} />
              </Link>
              <Link href={hero.secondary.href} className="btn btn-outline">
                {hero.secondary.label}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** D — Shop by category: three tall campaign cards, each a direct way into a department. */
export function ShopByCategory({ departments, counts }: { departments: Department[]; counts: Record<string, number> }) {
  return (
    <section className="container-lux py-14 lg:py-20" aria-labelledby="shop-by-category">
      <div className="reveal">
        <SectionHeader id="shop-by-category" eyebrow="Jewellery · Hair · Watches" title="Shop by category" align="center" />
      </div>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:gap-4">
        {departments.map((d, i) => (
          <li key={d.handle} className={i === 0 ? "col-span-2 md:col-span-1" : ""}>
            <Link href={`/shop/${d.handle}`} className="group relative block overflow-hidden bg-charcoal">
              <span className={`zoom-frame reveal-media relative block ${i === 0 ? "aspect-[4/3] md:aspect-[3/4]" : "aspect-[3/4]"}`}>
                <BrandImage asset={d.image} sizes="(min-width:768px) 32vw, (min-width:0px) 100vw" />
                <span className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-obsidian/85 via-obsidian/35 to-transparent" aria-hidden />
              </span>
              <span className="absolute inset-x-0 bottom-0 flex flex-col items-start p-4 text-ivory sm:p-6 lg:p-8">
                <span className="text-[11px] tracking-[0.14em] text-ivory/75 uppercase">{counts[d.handle] ?? 0} pieces</span>
                <span className="caps mt-1.5 text-[26px] sm:text-[32px] lg:text-[40px]">{d.handle === "wristwatches" ? "Watches" : d.name}</span>
                <span className="mt-3 inline-flex items-center gap-2 border-b border-ivory/70 pb-1 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors group-hover:border-ivory">
                  Shop now <ArrowIcon size={13} className="transition-transform duration-500 group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** E1 — The Jewel Edit, on ivory: the words, then a campaign photograph with a close-up of the work. */
export function JewelEdit() {
  const e = site.edits.jewel;
  return (
    <section className="bg-ivory" aria-labelledby="jewel-edit">
      <div className="container-lux grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-8 lg:py-24">
        <div className="reveal lg:col-span-4">
          <p className="eyebrow text-stone">{e.eyebrow}</p>
          <h2 id="jewel-edit" className="caps t-campaign mt-3">
            <Emphasis text={e.title} />
          </h2>
          <span className="mt-6 block h-px w-12 bg-gold" aria-hidden />
          <p className="mt-6 max-w-[34ch] font-serif text-[22px] leading-snug lg:text-[25px]">{e.copy}</p>
          <Link href={e.cta.href} className="btn btn-dark mt-9">
            {e.cta.label}
            <ArrowIcon size={14} />
          </Link>
        </div>
        <div className="relative lg:col-span-5">
          <Link href={e.cta.href} className="group reveal-media relative block aspect-[4/5] overflow-hidden bg-sand" tabIndex={-1} aria-hidden>
            <span className="zoom-frame absolute inset-0">
              <BrandImage asset={e.image} sizes="(min-width:1024px) 40vw, 100vw" />
            </span>
          </Link>
          {/* Phones: the close-up overlaps the photograph's corner. */}
          <Link href={e.detailLink.href} className="absolute -bottom-6 right-3 block w-[38%] outline outline-[6px] outline-ivory lg:hidden" aria-label={`Shop ${e.detailLink.label.toLowerCase()}`}>
            <span className="relative block aspect-[4/5] overflow-hidden bg-sand">
              <BrandImage asset={e.detail} sizes="40vw" />
            </span>
          </Link>
        </div>
        <Link href={e.detailLink.href} className="group hidden self-end lg:col-span-3 lg:block">
          <span className="zoom-frame reveal-media relative block aspect-[4/5] overflow-hidden bg-sand">
            <BrandImage asset={e.detail} sizes="22vw" />
          </span>
          <span className="link-arrow mt-4">
            Shop {e.detailLink.label.toLowerCase()} <ArrowIcon size={14} />
          </span>
        </Link>
      </div>
    </section>
  );
}

/** E2 — The Hair Edit, on charcoal: photographs first, then the words and texture shortcuts. */
export function HairEdit() {
  const e = site.edits.hair;
  return (
    <section className="bg-charcoal text-ivory" aria-labelledby="hair-edit">
      <div className="container-lux grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-8 lg:py-24">
        <div className="grid grid-cols-[1.45fr_1fr] items-end gap-2 lg:col-span-7 lg:gap-4">
          <Link href={e.cta.href} className="group reveal-media relative block aspect-[4/5] overflow-hidden bg-obsidian" tabIndex={-1} aria-hidden>
            <span className="zoom-frame absolute inset-0">
              <BrandImage asset={e.image} sizes="(min-width:1024px) 34vw, 58vw" />
            </span>
          </Link>
          <div className="reveal-media relative mb-[22%] aspect-[3/4] overflow-hidden bg-obsidian">
            <BrandImage asset={e.detail} sizes="(min-width:1024px) 22vw, 40vw" />
          </div>
        </div>
        <div className="reveal lg:col-span-4 lg:col-start-9">
          <p className="eyebrow text-gold">{e.eyebrow}</p>
          <h2 id="hair-edit" className="caps t-campaign mt-3">
            <Emphasis text={e.title} />
          </h2>
          <span className="mt-6 block h-px w-12 bg-gold/80" aria-hidden />
          <p className="mt-6 max-w-[30ch] font-serif text-[22px] leading-snug text-ivory/90 lg:text-[25px]">{e.copy}</p>
          <Link href={e.cta.href} className="btn btn-light mt-9">
            {e.cta.label}
            <ArrowIcon size={14} />
          </Link>
          <div className="mt-9 border-t border-ivory/15 pt-5">
            <p className="eyebrow text-ivory/55">Shop by texture</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {e.textures.map((t) => (
                <li key={t.label}>
                  <Link href={t.href} className="block border border-ivory/25 px-3.5 py-2 text-[13px] transition-colors hover:border-ivory hover:bg-ivory hover:text-obsidian">
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/** F / G — a merchandised product section (new in, best sellers). */
export function ProductSection({
  id,
  eyebrow,
  title,
  products,
  departments,
  viewAll,
  tone = "white",
  badge,
}: {
  id: string;
  eyebrow: string;
  title: string;
  products: Product[];
  departments: Department[];
  viewAll: { href: string; label: string };
  tone?: "white" | "ivory";
  badge?: "bestseller";
}) {
  if (!products.length) return null;
  return (
    <section className={tone === "ivory" ? "bg-ivory" : ""} aria-labelledby={id}>
      <div className="container-lux py-14 lg:py-20">
        <div className="reveal">
          <SectionHeader id={id} eyebrow={eyebrow} title={title} align="center" />
        </div>
        <div className="md:max-xl:[&_li:nth-child(n+7)]:hidden max-md:[&_li:nth-child(n+7)]:hidden">
          <ProductGrid products={products} departments={departments} badge={badge} />
        </div>
        <ViewAll href={viewAll.href} label={viewAll.label} />
      </div>
    </section>
  );
}

/** H — Brand editorial, on obsidian: the words at the left, a portrait and a detail at the right. */
export function DetailsEditorial() {
  const { story } = site;
  return (
    <section className="bg-obsidian text-ivory" aria-labelledby="details">
      <div className="container-lux grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-8 lg:py-24">
        <div className="reveal order-2 lg:order-1 lg:col-span-5">
          <p className="eyebrow text-gold">{story.eyebrow}</p>
          <h2 id="details" className="caps t-campaign mt-3">
            <Emphasis text={story.headline} />
          </h2>
          <p className="mt-6 max-w-[38ch] text-[16px] leading-relaxed text-ivory/70">{story.body}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href={story.cta.href} className="btn btn-light">
              {story.cta.label}
              <ArrowIcon size={14} />
            </Link>
            <Link href={story.secondary.href} className="link-arrow text-ivory">
              {story.secondary.label} <ArrowIcon size={14} />
            </Link>
          </div>
        </div>
        <div className="relative order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
          <div className="reveal-media relative ml-auto aspect-[4/5] w-[86%] overflow-hidden bg-charcoal lg:w-[80%]">
            <BrandImage asset={story.image} sizes="(min-width:1024px) 40vw, 86vw" />
          </div>
          <div className="reveal-media absolute bottom-[-6%] left-0 aspect-[4/5] w-[38%] overflow-hidden bg-charcoal outline outline-[6px] outline-obsidian lg:bottom-[8%] lg:w-[34%]">
            <BrandImage asset={story.detail} sizes="(min-width:1024px) 16vw, 38vw" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** I — Frequently asked questions: the heading and contact prompt at the left, the answers at the right. */
export function Faq() {
  return (
    <section className="container-lux py-14 lg:py-24" aria-labelledby="faq">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="reveal lg:col-span-4">
          <p className="eyebrow text-stone">Help</p>
          <h2 id="faq" className="caps t-section mt-2.5">
            Frequently asked questions
          </h2>
          <div className="mt-8 border-t border-line pt-6">
            <p className="font-serif text-[22px] leading-snug">Still have questions?</p>
            <p className="mt-2 max-w-[34ch] text-[14.5px] leading-relaxed text-stone">Find our contact details and customer care information on the Contact page.</p>
            <Link href="/contact" className="btn btn-outline mt-6">
              Contact us
            </Link>
          </div>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <FaqList items={site.faq} />
        </div>
      </div>
    </section>
  );
}

/**
 * Instagram gallery: shown only once the account handle is confirmed in content/site.ts. Until then
 * the homepage has no Instagram section, rather than stock images presented as posts.
 */
export function InstagramGallery() {
  const { instagram } = site;
  const handle = instagram.handle;
  if (!handle) return null;
  const layout = ["lg:row-span-2", "", "", "lg:row-span-2", "", ""];
  return (
    <section className="container-lux py-14 lg:py-20" aria-labelledby="instagram">
      <div className="reveal">
        <SectionHeader id="instagram" eyebrow="On Instagram" title={`@${handle}`} align="center" />
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:h-[640px] lg:grid-cols-4 lg:grid-rows-2 lg:gap-3">
        {instagram.tiles.map((tile, i) => (
          <li key={i} className={`group aspect-square lg:aspect-auto ${layout[i] ?? ""} ${i > 3 ? "max-sm:hidden" : ""}`}>
            <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" aria-label={`Instagram post ${i + 1}`} className="zoom-frame relative block h-full overflow-hidden bg-ivory">
              <BrandImage asset={tile} sizes="(min-width:1024px) 25vw, 50vw" compact />
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex justify-center">
        <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" className="link-arrow">
          <InstagramIcon size={15} /> Follow us
        </a>
      </div>
    </section>
  );
}
