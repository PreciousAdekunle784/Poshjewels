import Link from "next/link";
import type { Department, ImageAsset, Product } from "@/lib/commerce/types";
import { site } from "@/content/site";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon, InstagramIcon } from "@/components/ui/icons";
import { Emphasis, SectionHeader } from "@/components/ui/section-header";
import { ProductGrid } from "@/components/product/product-grid";

const line = (i: number) => ({ "--i": i }) as React.CSSProperties;

/**
 * Hero. Two compositions:
 * desktop: a split, words on white at the left and a large photograph bleeding to the right edge;
 * phones: a full-bleed portrait photograph with the words beneath it, so nothing covers the subject.
 */
export function Hero() {
  const { hero } = site;
  const words = (
    <>
      <p className="hero-line eyebrow text-stone" style={line(0)}>
        {hero.eyebrow}
      </p>
      <h1 className="hero-line display t-hero mt-3" style={line(1)}>
        <Emphasis text={hero.headline} />
      </h1>
      <p className="hero-line mt-6 max-w-[38ch] text-[16px] leading-relaxed text-charcoal/75" style={line(2)}>
        {hero.copy}
      </p>
      <div className="hero-line" style={line(3)}>
        <Link href={hero.cta.href} className="btn btn-dark mt-9">
          {hero.cta.label}
          <ArrowIcon size={16} />
        </Link>
      </div>
    </>
  );
  return (
    <section aria-label="Introduction">
      {/* Phones and tablets */}
      <div className="lg:hidden">
        <div className="relative aspect-[4/5] overflow-hidden bg-ivory sm:aspect-[5/4]">
          <BrandImage asset={hero.mobileImage} sizes="100vw" priority className="hero-media" />
        </div>
        <div className="container-lux pb-12 pt-8">{words}</div>
      </div>
      {/* Desktop */}
      <div className="hidden h-[min(calc(100svh-110px),820px)] min-h-[600px] grid-cols-12 lg:grid">
        <div className="col-span-5 flex items-center">
          <div className="w-full max-w-[560px] pl-[max(56px,calc((100vw-1440px)/2+56px))] pr-10">{words}</div>
        </div>
        <div className="relative col-span-7 overflow-hidden bg-ivory">
          <BrandImage asset={hero.image} sizes="58vw" priority className="hero-media" />
        </div>
      </div>
    </section>
  );
}

function CampaignCopy({ eyebrow, title, copy, links, tone = "dark" }: { eyebrow: string; title: string; copy: string; links: { href: string; label: string }[]; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <div className="reveal">
      <p className={`eyebrow ${light ? "text-gold" : "text-stone"}`}>{eyebrow}</p>
      <h2 className="display t-section mt-2">
        <Emphasis text={title} />
      </h2>
      <p className={`mt-5 max-w-[40ch] leading-relaxed ${light ? "text-ivory/70" : "text-stone"}`}>{copy}</p>
      <ul className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
        {links.map((l, i) => (
          <li key={l.href}>
            <Link href={l.href} className={i === 0 ? `btn ${light ? "btn-light" : "btn-dark"}` : "link-arrow"}>
              {l.label}
              <ArrowIcon size={15} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Jewellery campaign: elegance, craftsmanship and detail. A tall portrait, then the words and a
 * close-up of the work on white.
 */
export function JewelleryCampaign({ department, detail }: { department: Department; detail: ImageAsset }) {
  return (
    <section className="container-lux py-16 lg:py-28" aria-label={`${department.name} campaign`}>
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-0">
        <Link href={`/shop/${department.handle}`} className="group relative block aspect-[4/5] overflow-hidden bg-ivory lg:col-span-6" aria-label={`Shop ${department.name.toLowerCase()}`}>
          <span className="zoom-frame reveal-media absolute inset-0">
            <BrandImage asset={department.image} sizes="(min-width:1024px) 50vw, 100vw" />
          </span>
        </Link>
        <div className="lg:col-span-5 lg:col-start-8">
          <CampaignCopy
            eyebrow={department.name}
            title="Fine detail, made to be *layered.*"
            copy={department.description}
            links={[
              { href: `/shop/${department.handle}`, label: `Shop ${department.name.toLowerCase()}` },
              { href: `/shop/${department.handle}/necklaces`, label: "Necklaces" },
            ]}
          />
          <div className="reveal mt-12 grid grid-cols-[1fr_1.1fr] items-end gap-5">
            <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
              <BrandImage asset={detail} sizes="(min-width:1024px) 18vw, 45vw" />
            </div>
            <p className="pb-1 font-serif text-[19px] italic leading-snug text-stone">Every link, clasp and setting, seen up close.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Hair campaign: beauty, confidence and texture. A full-width charcoal band with a large portrait,
 * and a row of textures that lead straight to the pieces.
 */
export function HairCampaign({ department, textures }: { department: Department; textures: { label: string; href: string; image: ImageAsset }[] }) {
  return (
    <section className="bg-charcoal text-ivory" aria-label={`${department.name} campaign`}>
      <div className="container-lux grid gap-10 py-16 lg:grid-cols-12 lg:items-center lg:gap-0 lg:py-24">
        <div className="lg:col-span-5 lg:row-start-1">
          <CampaignCopy
            tone="light"
            eyebrow={department.name}
            title="Texture, worn with *confidence.*"
            copy={department.description}
            links={[
              { href: `/shop/${department.handle}`, label: `Shop ${department.name.toLowerCase()}` },
              { href: `/shop/${department.handle}/wigs`, label: "Wigs" },
            ]}
          />
          <ul className="reveal mt-12 grid grid-cols-4 gap-2.5" aria-label="Shop by texture">
            {textures.map((t) => (
              <li key={t.label}>
                <Link href={t.href} className="group block">
                  <span className="zoom-frame relative block aspect-square overflow-hidden rounded-full bg-obsidian">
                    <BrandImage asset={t.image} sizes="96px" compact className="[&_span]:hidden" />
                  </span>
                  <span className="mt-2.5 block text-center text-[12.5px] text-ivory/75 transition-colors group-hover:text-ivory">{t.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Link href={`/shop/${department.handle}`} className="group relative block aspect-[4/5] overflow-hidden bg-obsidian lg:col-span-6 lg:col-start-7 lg:row-start-1" aria-label={`Shop ${department.name.toLowerCase()}`}>
          <span className="zoom-frame reveal-media absolute inset-0">
            <BrandImage asset={department.image} sizes="(min-width:1024px) 50vw, 100vw" />
          </span>
        </Link>
      </div>
    </section>
  );
}

/**
 * Wristwatches campaign: timeless style. Obsidian, wide and still: a landscape photograph across
 * most of the width, with the words set in the margin below a single gold rule.
 */
export function WatchCampaign({ department }: { department: Department }) {
  const { promo } = site;
  const [women, men] = department.categories;
  return (
    <section className="bg-obsidian text-ivory" aria-label={`${department.name} campaign`}>
      <div className="container-lux py-16 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-0">
          <div className="lg:col-span-4">
            <span className="mb-8 block h-px w-14 bg-gold" aria-hidden />
            <CampaignCopy
              tone="light"
              eyebrow={promo.eyebrow}
              title={promo.headline}
              copy={promo.copy}
              links={[
                { href: promo.cta.href, label: promo.cta.label },
                ...(women ? [{ href: `/shop/${department.handle}/${women.handle}`, label: "Women's" }] : []),
                ...(men ? [{ href: `/shop/${department.handle}/${men.handle}`, label: "Men's" }] : []),
              ]}
            />
          </div>
          <Link href={promo.cta.href} className="group relative block aspect-[4/3] overflow-hidden bg-charcoal lg:col-span-7 lg:col-start-6 lg:aspect-[16/11]" aria-label={promo.cta.label}>
            <span className="zoom-frame reveal-media absolute inset-0">
              <BrandImage asset={promo.image} sizes="(min-width:1024px) 58vw, 100vw" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/** New arrivals: two columns on phones, three on tablets, four on desktop. */
export function NewArrivals({ products, departments }: { products: Product[]; departments: Department[] }) {
  if (!products.length) return null;
  return (
    <section className="container-lux py-16 lg:py-24" aria-labelledby="new-arrivals">
      <div className="reveal">
        <SectionHeader id="new-arrivals" eyebrow="Just in" title="New arrivals" href="/new-arrivals" />
      </div>
      <div className="max-md:[&_li:nth-child(n+7)]:hidden md:max-xl:[&_li:nth-child(n+7)]:hidden">
        <ProductGrid products={products} departments={departments} />
      </div>
    </section>
  );
}

/** Brand story on ivory. Says only what the brand does: no invented history or claims. */
export function BrandStory() {
  const { story } = site;
  return (
    <section className="bg-ivory" aria-labelledby="story">
      <div className="container-lux grid items-center gap-10 py-16 lg:grid-cols-12 lg:gap-8 lg:py-28">
        <div className="relative grid grid-cols-[1fr_0.62fr] items-end gap-3 lg:col-span-6 lg:gap-4">
          <div className="reveal-media relative aspect-[4/5] overflow-hidden bg-sand">
            <BrandImage asset={story.image} sizes="(min-width:1024px) 32vw, 60vw" />
          </div>
          <div className="reveal-media relative mb-[18%] aspect-[3/4] overflow-hidden bg-sand">
            <BrandImage asset={story.detail} sizes="(min-width:1024px) 18vw, 36vw" />
          </div>
        </div>
        <div className="reveal lg:col-span-5 lg:col-start-8">
          <p className="eyebrow text-stone">{story.eyebrow}</p>
          <h2 id="story" className="display t-section mt-2">
            <Emphasis text={story.headline} />
          </h2>
          <span className="mt-7 block h-px w-14 bg-gold" aria-hidden />
          <p className="mt-7 max-w-[44ch] leading-relaxed text-stone">{story.body}</p>
          <Link href={story.cta.href} className="link-arrow mt-9">
            {story.cta.label}
            <ArrowIcon size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Instagram: an editorial, asymmetric gallery rather than a uniform widget grid. Static images
 * until the account is confirmed; then the tiles link to the profile.
 */
export function InstagramGallery() {
  const { instagram } = site;
  const handle = instagram.handle;
  // Desktop layout: two tall tiles and four squares across a 4-column grid.
  const layout = ["lg:row-span-2", "", "", "lg:row-span-2", "", ""];
  const Tile = ({ i }: { i: number }) => (
    <span className="zoom-frame relative block h-full min-h-0 overflow-hidden bg-ivory">
      <BrandImage asset={instagram.tiles[i]} sizes="(min-width:1024px) 25vw, 50vw" compact />
      {handle && <span className="absolute inset-0 bg-obsidian/0 transition-colors duration-500 group-hover:bg-obsidian/15" aria-hidden />}
    </span>
  );
  return (
    <section className="container-lux py-16 lg:py-24" aria-labelledby="instagram">
      <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-11">
        <div>
          <p className="eyebrow text-stone">On Instagram</p>
          <h2 id="instagram" className="display t-section mt-2">
            Worn <em>beautifully</em>
          </h2>
        </div>
        {handle ? (
          <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" className="link-arrow mb-1.5">
            <InstagramIcon size={16} /> @{handle}
          </a>
        ) : (
          <p className="mb-1.5 text-[13px] text-stone">Our Instagram is coming soon.</p>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:h-[640px] lg:grid-cols-4 lg:grid-rows-2 lg:gap-3">
        {instagram.tiles.map((_, i) => (
          <li key={i} className={`group aspect-square lg:aspect-auto ${layout[i] ?? ""} ${i > 3 ? "max-sm:hidden" : ""}`}>
            {handle ? (
              <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" aria-label={`Instagram post ${i + 1}`} className="block h-full">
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
