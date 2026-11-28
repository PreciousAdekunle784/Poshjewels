import Link from "next/link";
import type { Department, Product } from "@/lib/commerce/types";
import { site } from "@/content/site";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon, InstagramIcon } from "@/components/ui/icons";
import { Emphasis, SectionHeader } from "@/components/ui/section-header";
import { ProductGrid } from "@/components/product/product-grid";

/*
 * Homepage art direction
 * ──────────────────────
 * One shopping journey in three chapters: the hero names the offer and indexes the departments
 * (01 Jewellery, 02 Hair, 03 Wristwatches); each department then gets its own composition and
 * ground, so the page never repeats the same image-and-text block:
 *   hero (photograph + ivory panel) → 01 jewellery, a category grid on white → new arrivals on
 *   ivory → 02 hair, an index beside a portrait on charcoal → best sellers on white →
 *   03 wristwatches, two shopping paths on obsidian → brand story on ivory → footer.
 */

const line = (i: number) => ({ "--i": i }) as React.CSSProperties;
const chapter = (departments: Department[], handle: string) => String(departments.findIndex((d) => d.handle === handle) + 1).padStart(2, "0");

/** Chapter label shared by the department sections and the hero index. */
function Chapter({ n, name, tone = "dark" }: { n: string; name: string; tone?: "dark" | "light" }) {
  return (
    <p className={`flex items-baseline gap-3 ${tone === "light" ? "text-ivory/70" : "text-stone"}`}>
      <span className="price text-[12px] tracking-[0.08em]">{n}</span>
      <span className={`h-px w-8 self-center ${tone === "light" ? "bg-gold/70" : "bg-gold"}`} aria-hidden />
      <span className="eyebrow">{name}</span>
    </p>
  );
}

/**
 * Hero. The offer is stated in the first screen on every device.
 * Phones: a portrait photograph with the headline and action set on it, then one line of copy and
 * the three departments as a row of links, so the CTA never falls below the fold.
 * Desktop: the photograph at the left; an ivory panel at the right carries the words, the action and
 * an index of the three departments with small images.
 */
export function Hero({ departments }: { departments: Department[] }) {
  const { hero } = site;
  return (
    <section aria-label="Introduction">
      {/* Phones and tablets */}
      <div className="lg:hidden">
        <div className="relative h-[min(56svh,540px)] min-h-[340px] overflow-hidden bg-obsidian">
          <BrandImage asset={hero.mobileImage} sizes="100vw" priority className="hero-media" />
          {/* Legibility shade for the words on the photograph (black only, not decorative). */}
          <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-obsidian/80 via-obsidian/35 to-transparent" aria-hidden />
          <div className="container-lux absolute inset-x-0 bottom-0 pb-6 text-ivory">
            <p className="hero-line text-[12.5px] tracking-[0.04em] text-ivory/80" style={line(0)}>
              {hero.eyebrow}
            </p>
            <h1 className="hero-line display mt-2 text-[clamp(44px,12vw,64px)] leading-[0.98]" style={line(1)}>
              <Emphasis text={hero.headline} />
            </h1>
            <div className="hero-line mt-5" style={line(2)}>
              <Link href={hero.cta.href} className="btn btn-light min-h-[48px]">
                {hero.cta.label}
                <ArrowIcon size={16} />
              </Link>
            </div>
          </div>
        </div>
        <div className="container-lux pt-4">
          <p className="max-w-[44ch] text-[14.5px] leading-relaxed text-stone">{hero.copy}</p>
        </div>
        <nav aria-label="Shop by department" className="container-lux mt-4">
          <ul className="grid grid-cols-3 border-y border-line">
            {departments.map((d, i) => (
              <li key={d.handle} className={i > 0 ? "border-l border-line" : ""}>
                <Link href={`/shop/${d.handle}`} className="flex h-[52px] items-center justify-center gap-1.5 text-[13.5px]">
                  {d.name}
                  <ArrowIcon size={13} className="text-stone" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Desktop */}
      <div className="hidden min-h-[min(calc(100svh-110px),780px)] grid-cols-12 lg:grid">
        <div className="relative col-span-7 overflow-hidden bg-obsidian">
          <BrandImage asset={hero.image} sizes="58vw" priority className="hero-media" />
        </div>
        <div className="col-span-5 flex flex-col justify-between gap-12 bg-ivory px-12 py-12 xl:px-16 xl:py-14">
          <div className="max-w-[500px]">
            <p className="hero-line text-[13px] tracking-[0.04em] text-stone" style={line(0)}>
              {hero.eyebrow}
            </p>
            <h1 className="hero-line display mt-4 text-[clamp(56px,5.4vw,84px)] leading-[0.98]" style={line(1)}>
              <Emphasis text={hero.headline} />
            </h1>
            <p className="hero-line mt-6 max-w-[38ch] text-[16px] leading-relaxed text-charcoal/75" style={line(2)}>
              {hero.copy}
            </p>
            <div className="hero-line" style={line(3)}>
              <Link href={hero.cta.href} className="btn btn-dark mt-8">
                {hero.cta.label}
                <ArrowIcon size={16} />
              </Link>
            </div>
          </div>
          <nav aria-label="Shop by department" className="hero-line" style={line(4)}>
            <ul className="border-t border-obsidian/15">
              {departments.map((d, i) => {
                const thumb = hero.departmentImages[d.handle] ?? d.image;
                return (
                  <li key={d.handle} className="border-b border-obsidian/15">
                    <Link href={`/shop/${d.handle}`} className="group grid grid-cols-[56px_1fr_auto] items-center gap-5 py-3">
                      <span className="zoom-frame relative block aspect-[4/5] overflow-hidden bg-sand">
                        <BrandImage asset={thumb} sizes="56px" compact className="[&_span]:hidden" />
                      </span>
                      <span>
                        <span className="price block text-[11.5px] tracking-[0.08em] text-stone">{String(i + 1).padStart(2, "0")}</span>
                        <span className="block font-serif text-[24px] leading-tight">{d.name}</span>
                      </span>
                      <span className="flex items-center gap-3 text-[13px] text-stone">
                        <span className="hidden xl:inline">{d.tagline}</span>
                        <ArrowIcon size={16} className="text-obsidian transition-transform duration-500 group-hover:translate-x-1" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}

/**
 * 01 Jewellery. A category grid on white: the featured category large, the rest around it, each
 * tile a direct way in. The heading and the main action sit above, aligned to the grid.
 */
export function JewelleryCollection({ department, departments }: { department: Department; departments: Department[] }) {
  const copy = site.departments[department.handle];
  const featureHandle = copy?.feature ?? department.categories[0]?.handle;
  const feature = department.categories.find((c) => c.handle === featureHandle) ?? department.categories[0];
  const rest = department.categories.filter((c) => c !== feature).slice(0, 4);
  if (!feature) return null;
  return (
    <section className="container-lux py-14 lg:py-20" aria-labelledby="jewellery-heading">
      <div className="reveal grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-6">
          <Chapter n={chapter(departments, department.handle)} name={department.name} />
          <h2 id="jewellery-heading" className="display t-section mt-3">
            <Emphasis text={copy?.headline ?? department.name} />
          </h2>
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <p className="max-w-[44ch] leading-relaxed text-stone">{copy?.copy ?? department.description}</p>
          <Link href={`/shop/${department.handle}`} className="btn btn-dark mt-6">
            Shop all {department.name.toLowerCase()}
            <ArrowIcon size={15} />
          </Link>
        </div>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-2 lg:mt-12 lg:h-[min(72vw,700px)] lg:grid-cols-4 lg:grid-rows-2 lg:gap-3">
        {[feature, ...rest].map((c, i) => {
          const big = i === 0;
          return (
            <li key={c.handle} className={big ? "col-span-2 aspect-[4/3] sm:aspect-[16/9] lg:row-span-2 lg:aspect-auto" : "aspect-[4/5] lg:aspect-auto"}>
              <Link href={`/shop/${department.handle}/${c.handle}`} className="group relative block h-full overflow-hidden bg-ivory">
                <span className="zoom-frame reveal-media absolute inset-0">
                  <BrandImage asset={c.image} sizes={big ? "(min-width:1024px) 48vw, 100vw" : "(min-width:1024px) 24vw, 50vw"} />
                </span>
                <span className={`absolute bottom-0 left-0 z-10 bg-white ${big ? "px-5 py-4 lg:px-6 lg:py-5" : "px-3.5 py-2.5 lg:px-4 lg:py-3"}`}>
                  <span className={`flex items-center gap-2.5 font-serif leading-tight ${big ? "text-[26px] lg:text-[32px]" : "text-[18px] lg:text-[22px]"}`}>
                    {c.name}
                    <ArrowIcon size={big ? 17 : 14} className="transition-transform duration-500 group-hover:translate-x-1" />
                  </span>
                  {big && <span className="mt-1 hidden text-[13px] text-stone sm:block">{c.description}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** New arrivals on ivory: the change of ground marks the move from browsing to products. */
export function NewArrivals({ products, departments }: { products: Product[]; departments: Department[] }) {
  if (!products.length) return null;
  return (
    <section className="bg-ivory" aria-labelledby="new-arrivals">
      <div className="container-lux py-14 lg:py-20">
        <div className="reveal">
          <SectionHeader id="new-arrivals" eyebrow="Just in" title="New arrivals" href="/new-arrivals" linkLabel="Shop all new arrivals" />
        </div>
        <div className="max-md:[&_li:nth-child(n+5)]:hidden md:max-xl:[&_li:nth-child(n+7)]:hidden">
          <ProductGrid products={products} departments={departments} />
        </div>
      </div>
    </section>
  );
}

/**
 * 02 Hair. On charcoal: the categories as an editorial index (name, what it is, a way in) beside a
 * tall portrait. A different rhythm from the jewellery grid, in the same type and palette.
 */
export function HairCollection({ department, departments }: { department: Department; departments: Department[] }) {
  const copy = site.departments[department.handle];
  return (
    <section className="bg-charcoal text-ivory" aria-labelledby="hair-heading">
      <div className="container-lux grid gap-10 py-14 lg:grid-cols-12 lg:gap-0 lg:py-20">
        <Link href={`/shop/${department.handle}`} className="group relative block aspect-[4/3] overflow-hidden bg-obsidian sm:aspect-[16/10] lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:aspect-auto lg:min-h-[640px]" aria-label={`Shop ${department.name.toLowerCase()}`} tabIndex={-1}>
          <span className="zoom-frame reveal-media absolute inset-0">
            <BrandImage asset={department.image} sizes="(min-width:1024px) 50vw, 100vw" />
          </span>
        </Link>
        <div className="flex flex-col justify-between lg:col-span-5 lg:row-start-1">
          <div className="reveal">
            <Chapter n={chapter(departments, department.handle)} name={department.name} tone="light" />
            <h2 id="hair-heading" className="display t-section mt-3">
              <Emphasis text={copy?.headline ?? department.name} />
            </h2>
            <p className="mt-5 max-w-[44ch] leading-relaxed text-ivory/70">{copy?.copy ?? department.description}</p>
          </div>
          <div className="mt-10 lg:mt-12">
            <ul className="border-t border-ivory/15" aria-label={`${department.name} categories`}>
              {department.categories.map((c) => (
                <li key={c.handle} className="border-b border-ivory/15">
                  <Link href={`/shop/${department.handle}/${c.handle}`} className="group flex items-center justify-between gap-6 py-3.5 lg:py-4">
                    <span className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-5">
                      <span className="font-serif text-[23px] leading-tight lg:text-[26px]">{c.name}</span>
                      <span className="truncate text-[13px] text-ivory/50">{c.description}</span>
                    </span>
                    <ArrowIcon size={16} className="shrink-0 text-ivory/70 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-ivory" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/shop/${department.handle}`} className="btn btn-light mt-8">
              Shop all {department.name.toLowerCase()}
              <ArrowIcon size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * 03 Wristwatches. On obsidian: a centred, quiet heading, then the two shopping paths, women's and
 * men's, as matched photographs. Other collections follow as a text link.
 */
export function WatchCollection({ department, departments }: { department: Department; departments: Department[] }) {
  const copy = site.departments[department.handle];
  const paths = ["womens", "mens"].map((h) => department.categories.find((c) => c.handle === h)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const others = department.categories.filter((c) => !paths.includes(c));
  return (
    <section className="bg-obsidian text-ivory" aria-labelledby="watches-heading">
      <div className="container-lux py-14 lg:py-20">
        <div className="reveal mx-auto flex max-w-[640px] flex-col items-center text-center">
          <Chapter n={chapter(departments, department.handle)} name={department.name} tone="light" />
          <h2 id="watches-heading" className="display t-section mt-3">
            <Emphasis text={copy?.headline ?? department.name} />
          </h2>
          <p className="mt-4 max-w-[40ch] leading-relaxed text-ivory/70 [text-wrap:balance]">{copy?.copy ?? department.description}</p>
          <Link href={`/shop/${department.handle}`} className="btn btn-light mt-7">
            Shop all {department.name.toLowerCase()}
            <ArrowIcon size={15} />
          </Link>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-2 lg:mt-14 lg:gap-3">
          {paths.map((c) => (
            <li key={c.handle}>
              <Link href={`/shop/${department.handle}/${c.handle}`} className="group block">
                <span className="zoom-frame reveal-media relative block aspect-[3/4] overflow-hidden bg-charcoal lg:aspect-[4/3]">
                  <BrandImage asset={c.image} sizes="(min-width:1024px) 48vw, 50vw" />
                </span>
                <span className="mt-3 flex items-center justify-between gap-3 lg:mt-4">
                  <span>
                    <span className="block font-serif text-[18px] leading-tight sm:text-[21px] lg:text-[28px]">{c.name}</span>
                    <span className="mt-0.5 hidden text-[13px] text-ivory/55 sm:block">{c.description}</span>
                  </span>
                  <ArrowIcon size={16} className="hidden shrink-0 transition-transform duration-500 group-hover:translate-x-1 sm:block" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {others.length > 0 && (
          <p className="mt-8 text-center text-[13.5px] text-ivory/60">
            Also:{" "}
            {others.map((c, i) => (
              <span key={c.handle}>
                {i > 0 && ", "}
                <Link href={`/shop/${department.handle}/${c.handle}`} className="text-ivory underline underline-offset-4">
                  {c.name.toLowerCase()}
                </Link>
              </span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}

/** Brand story on ivory. Says only what the brand does: no invented history or claims. */
export function BrandStory() {
  const { story } = site;
  return (
    <section className="bg-ivory" aria-labelledby="story">
      <div className="container-lux grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-8 lg:py-20">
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
          <p className="mt-6 max-w-[44ch] leading-relaxed text-stone">{story.body}</p>
          <Link href={story.cta.href} className="link-arrow mt-8">
            {story.cta.label}
            <ArrowIcon size={15} />
          </Link>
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
      <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-11">
        <div>
          <p className="eyebrow text-stone">On Instagram</p>
          <h2 id="instagram" className="display t-section mt-2">
            @{handle}
          </h2>
        </div>
        <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" className="link-arrow mb-1.5">
          <InstagramIcon size={16} /> Follow us
        </a>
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
    </section>
  );
}
