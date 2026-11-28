import Link from "next/link";
import type { Department, Product } from "@/lib/commerce/types";
import { site } from "@/content/site";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon, InstagramIcon } from "@/components/ui/icons";
import { Emphasis, SectionHeader } from "@/components/ui/section-header";
import { ProductGrid } from "@/components/product/product-grid";
import { ProductCard } from "@/components/product/product-card";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { formatMoney } from "@/lib/format";

const categoryOf = (departments: Department[], p: Product) => departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name;

/** 1 — Editorial hero: full-bleed campaign on desktop, portrait image with text beneath on phones. */
export function Hero() {
  const { hero } = site;
  return (
    <section aria-label="Introduction" className="relative">
      <div className="relative aspect-[4/5] sm:aspect-[4/3] lg:hidden">
        <BrandImage asset={hero.mobileImage} sizes="100vw" priority align="right" />
      </div>
      <div className="relative hidden h-[min(86svh,880px)] min-h-[580px] lg:block">
        <BrandImage asset={hero.image} sizes="100vw" priority align="right" />
      </div>
      <div className="container-lux lg:absolute lg:inset-0 lg:flex lg:items-end">
        <div className="max-w-[560px] py-9 lg:pb-20 lg:pt-0">
          <p className="eyebrow text-stone">{hero.eyebrow}</p>
          <h1 className="display t-hero mt-3">
            <Emphasis text={hero.headline} />
          </h1>
          <p className="mt-5 max-w-[40ch] text-[16px] leading-relaxed text-charcoal/80">{hero.copy}</p>
          <Link href={hero.cta.href} className="btn btn-dark mt-8">
            {hero.cta.label}
            <ArrowIcon size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** 2 — Department campaigns: an asymmetric trio, jewellery as the anchor. */
export function DepartmentCampaigns({ departments }: { departments: Department[] }) {
  const [anchor, ...rest] = departments;
  if (!anchor) return null;
  const Tile = ({ d, className, sizes }: { d: Department; className: string; sizes: string }) => (
    <Link href={`/shop/${d.handle}`} className={`group relative block overflow-hidden ${className}`}>
      <span className="zoom-frame absolute inset-0">
        <BrandImage asset={d.image} sizes={sizes} align="right" />
      </span>
      <span className="absolute bottom-0 left-0 z-10 bg-white px-5 py-4 sm:px-6 sm:py-5">
        <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-stone">{d.tagline}</span>
        <span className="display mt-1 flex items-center gap-3 text-[30px] sm:text-[36px]">
          {d.name}
          <ArrowIcon size={18} className="transition-transform duration-500 group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
  return (
    <section className="container-lux py-14 lg:py-24" aria-labelledby="departments">
      <SectionHeader id="departments" eyebrow="The departments" title="Three ways to finish the look" />
      <div className="grid gap-3 lg:h-[780px] lg:grid-cols-12 lg:grid-rows-2 lg:gap-5">
        <Tile d={anchor} className="aspect-[4/5] sm:aspect-[16/11] lg:col-span-7 lg:row-span-2 lg:aspect-auto" sizes="(min-width:1024px) 58vw, 100vw" />
        {rest.map((d) => (
          <Tile key={d.handle} d={d} className="aspect-[16/11] lg:col-span-5 lg:aspect-auto" sizes="(min-width:1024px) 40vw, 100vw" />
        ))}
      </div>
    </section>
  );
}

/** 4 — New arrivals: the reference's two-column grid on phones, four columns on desktop. */
export function NewArrivals({ products, departments }: { products: Product[]; departments: Department[] }) {
  if (!products.length) return null;
  return (
    <section className="container-lux py-14 lg:py-24" aria-labelledby="new-arrivals">
      <SectionHeader id="new-arrivals" eyebrow="Just in" title="New arrivals" href="/new-arrivals" />
      <div className="max-md:[&_li:nth-child(n+7)]:hidden">
        <ProductGrid products={products} departments={departments} />
      </div>
    </section>
  );
}

/** 5 — Featured: one hero product presented editorially beside a 2 × 2 of further picks. */
export function FeaturedProducts({ products, departments }: { products: Product[]; departments: Department[] }) {
  const [lead, ...others] = products;
  if (!lead) return null;
  const leadImage = lead.images[1] ?? lead.images[0];
  return (
    <section className="bg-ivory" aria-labelledby="featured">
      <div className="container-lux py-14 lg:py-24">
        <SectionHeader id="featured" eyebrow="Selected for you" title="Featured pieces" />
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <Link href={`/products/${lead.handle}`} className="group block lg:col-span-6">
            <span className="zoom-frame relative block aspect-[4/5] overflow-hidden">
              <BrandImage asset={leadImage} sizes="(min-width:1024px) 48vw, 100vw" align="right" />
            </span>
            <span className="mt-4 flex items-baseline justify-between gap-4">
              <span>
                <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-stone">{categoryOf(departments, lead)}</span>
                <span className="display mt-1 block text-[28px]">{lead.title}</span>
              </span>
              <span className="price text-[15px]">{formatMoney(Math.min(...lead.variants.map((v) => v.price.amount)))}</span>
            </span>
          </Link>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-9 md:gap-x-5 lg:col-span-6">
            {others.slice(0, 4).map((p) => (
              <li key={p.id}>
                <ProductCard product={p} categoryName={categoryOf(departments, p)} sizes="(min-width:1024px) 23vw, 48vw" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** 6 — Brand story on obsidian, the one dark editorial moment before the product rails resume. */
export function BrandStory() {
  const { story } = site;
  return (
    <section className="bg-obsidian text-ivory" aria-labelledby="story">
      <div className="container-lux grid items-center gap-10 py-16 lg:grid-cols-12 lg:gap-8 lg:py-28">
        <div className="relative aspect-[4/5] overflow-hidden lg:col-span-5">
          <BrandImage asset={story.image} sizes="(min-width:1024px) 40vw, 100vw" />
        </div>
        <div className="lg:col-span-5 lg:col-start-7">
          <p className="eyebrow text-gold">{story.eyebrow}</p>
          <h2 id="story" className="display t-section mt-3">
            <Emphasis text={story.headline} />
          </h2>
          <span className="mt-7 block h-px w-14 bg-gold" aria-hidden />
          <p className="mt-7 max-w-[46ch] leading-relaxed text-ivory/75">{story.body}</p>
          <Link href={story.cta.href} className="btn btn-light mt-9">
            {story.cta.label}
          </Link>
        </div>
        <div className="relative hidden aspect-[4/5] self-end overflow-hidden lg:col-span-2 lg:col-start-11 lg:block lg:translate-y-10">
          <BrandImage asset={story.detail} sizes="16vw" compact />
        </div>
      </div>
    </section>
  );
}

/** 8 — Promotional campaign: a large banner, as in the reference, with one clear action. */
export function PromoCampaign() {
  const { promo } = site;
  return (
    <section aria-labelledby="promo" className="relative overflow-hidden bg-obsidian text-ivory">
      <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-auto lg:h-[620px]">
        <BrandImage asset={promo.image} sizes="100vw" align="right" />
      </div>
      <div className="container-lux absolute inset-0 flex items-end">
        <div className="max-w-[520px] pb-10 lg:pb-16">
          <p className="eyebrow text-gold">{promo.eyebrow}</p>
          <h2 id="promo" className="display t-section mt-3">
            <Emphasis text={promo.headline} />
          </h2>
          <p className="mt-4 max-w-[38ch] text-ivory/75">{promo.copy}</p>
          <Link href={promo.cta.href} className="btn btn-light mt-7">
            {promo.cta.label}
            <ArrowIcon size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** 9 — Instagram gallery. Static tiles until the account and feed are connected. */
export function InstagramGallery() {
  const { instagram } = site;
  const handle = instagram.handle;
  const Tile = ({ i }: { i: number }) => (
    <span className="zoom-frame relative block aspect-square overflow-hidden">
      <BrandImage asset={instagram.tiles[i]} sizes="(min-width:1024px) 16vw, 33vw" compact />
    </span>
  );
  return (
    <section className="container-lux py-14 lg:py-24" aria-labelledby="instagram">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-stone">Instagram</p>
          <h2 id="instagram" className="display t-section mt-2">
            Worn by you
          </h2>
        </div>
        {handle && (
          <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" className="link-arrow mb-1.5">
            <InstagramIcon size={16} /> @{handle}
          </a>
        )}
      </div>
      <ul className="grid grid-cols-3 gap-1.5 lg:grid-cols-6 lg:gap-3">
        {instagram.tiles.map((_, i) => (
          <li key={i} className="group">
            {handle ? (
              <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" aria-label={`Instagram post ${i + 1}`}>
                <Tile i={i} />
              </a>
            ) : (
              <Tile i={i} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 10 — Newsletter on warm ivory. */
export function NewsletterBand() {
  return (
    <section className="bg-ivory" aria-labelledby="newsletter">
      <div className="container-lux grid items-end gap-8 py-16 lg:grid-cols-2 lg:gap-20 lg:py-24">
        <div>
          <h2 id="newsletter" className="display t-section">
            {site.newsletter.headline}
          </h2>
          <p className="mt-3 max-w-[40ch] text-stone">{site.newsletter.copy}</p>
        </div>
        <NewsletterForm tone="light" />
      </div>
    </section>
  );
}
