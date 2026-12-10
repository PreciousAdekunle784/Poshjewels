import Image from "next/image";
import Link from "next/link";
import { site as staticSite } from "@/content/site";
import { getSite } from "@/lib/server/content";
import { BrandImage } from "@/components/ui/brand-image";
import { markImage } from "@/lib/media-loader";
import { ArrowIcon } from "@/components/ui/icons";
import { Emphasis } from "@/components/ui/section-header";

/*
 * Brand identity sections, built from the client's brand document. One source of copy
 * (`site.brand` in content/site.ts) so the promise reads the same on every page:
 *   QUALITY & DURABILITY, held up by three pillars — Quality, Durability, Love.
 */

const numeral = (i: number) => String(i + 1).padStart(2, "0");

/** The RS monogram as a small seal above brand statements. */
function Seal({ className = "h-12 w-auto" }: { className?: string }) {
  return <Image {...markImage(staticSite.logo.mark)} alt="" width={staticSite.logo.width} height={staticSite.logo.height} className={className} />;
}

/** Our promise: Quality & Durability, then the three pillars. Raised ground, centred, gold rules. */
export async function BrandPromise({ id = "promise", withLink = true }: { id?: string; withLink?: boolean }) {
  const site = await getSite();
  const { promise, pillars } = site.brand;
  return (
    <section id={id} className="scroll-mt-32 border-y border-hairline bg-deep" aria-labelledby={`${id}-title`}>
      <div className="container-lux py-16 lg:py-24">
        <div className="reveal mx-auto flex max-w-[720px] flex-col items-center text-center">
          <Seal className="h-14 w-auto lg:h-16" />
          <p className="eyebrow mt-6 text-gold">{promise.eyebrow}</p>
          <h2 id={`${id}-title`} className="caps mt-3 text-[clamp(40px,6vw,84px)]">
            <Emphasis text={promise.title} />
          </h2>
          <p className="mt-5 max-w-[46ch] font-serif text-[20px] leading-snug text-ink/85 lg:text-[23px]">{promise.intro}</p>
        </div>
        <ol className="mt-12 grid gap-px bg-hairline sm:grid-cols-3 lg:mt-16">
          {pillars.map((p, i) => (
            <li key={p.title} className="reveal bg-deep px-2 py-8 text-center sm:px-6 lg:px-10 lg:py-10">
              <span className="price block text-[12px] tracking-[0.18em] text-gold">{numeral(i)}</span>
              <span className="mx-auto mt-4 block h-px w-10 bg-gold/70" aria-hidden />
              <h3 className="caps mt-5 text-[28px] lg:text-[34px]">{p.title}</h3>
              <p className="mx-auto mt-3 max-w-[34ch] text-[14.5px] leading-relaxed text-muted">{p.text}</p>
            </li>
          ))}
        </ol>
        {withLink && (
          <div className="mt-10 flex justify-center lg:mt-12">
            <Link href={promise.cta.href} className="link-arrow">
              {promise.cta.label} <ArrowIcon size={14} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

/** Why choose us: the brand values as four numbered statements. */
export async function WhyChooseUs() {
  const site = await getSite();
  return (
    <section className="container-lux py-16 lg:py-24" aria-labelledby="why-us">
      <div className="reveal grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-6">
          <p className="eyebrow text-gold">Why choose us</p>
          <h2 id="why-us" className="caps t-section mt-2.5">
            More than an accessories <em>store</em>
          </h2>
        </div>
        <p className="max-w-[44ch] text-muted lg:col-span-5 lg:col-start-8">A brand built on quality, durability, customer satisfaction and a genuine love for the people who wear our pieces.</p>
      </div>
      <ul className="mt-10 grid gap-px bg-hairline sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
        {site.brand.values.map((v, i) => (
          <li key={v.title} className="reveal bg-ground py-7 pr-6 sm:px-6 lg:py-9 lg:first:pl-0">
            <span className="price text-[12px] tracking-[0.18em] text-gold">{numeral(i)}</span>
            <h3 className="mt-4 font-serif text-[24px] leading-tight">{v.title}</h3>
            <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{v.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Customer philosophy: one big family. Deep ground, words at the left, portrait and detail at the right. */
export async function FamilyEditorial({ showStoryLink = true }: { showStoryLink?: boolean }) {
  const site = await getSite();
  const f = site.brand.family;
  return (
    <section className="bg-deep text-ink" aria-labelledby="family">
      <div className="container-lux grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-8 lg:py-24">
        <div className="reveal order-2 lg:order-1 lg:col-span-5">
          <p className="eyebrow text-gold">{f.eyebrow}</p>
          <h2 id="family" className="caps t-campaign mt-3">
            <Emphasis text={f.headline} />
          </h2>
          <p className="mt-6 max-w-[40ch] font-serif text-[21px] leading-snug text-ink/90 lg:text-[24px]">{f.body}</p>
          <p className="mt-5 max-w-[42ch] text-[15px] leading-relaxed text-muted">{f.note}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href={f.cta.href} className="btn btn-light">
              {f.cta.label}
              <ArrowIcon size={14} />
            </Link>
            {showStoryLink && (
              <Link href={f.secondary.href} className="link-arrow text-ink">
                {f.secondary.label} <ArrowIcon size={14} />
              </Link>
            )}
          </div>
        </div>
        <div className="relative order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
          <div className="reveal-media relative ml-auto aspect-[4/5] w-[86%] overflow-hidden bg-smoke lg:w-[80%]">
            <BrandImage asset={f.image} sizes="(min-width:1024px) 40vw, 86vw" />
          </div>
          <div className="reveal-media absolute bottom-[-6%] left-0 aspect-[4/5] w-[38%] overflow-hidden bg-smoke outline outline-[6px] outline-deep lg:bottom-[8%] lg:w-[34%]">
            <BrandImage asset={f.detail} sizes="(min-width:1024px) 16vw, 38vw" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Vision: a centred closing statement under the monogram. */
export async function BrandVision() {
  const site = await getSite();
  const v = site.brand.vision;
  return (
    <section className="border-t border-hairline bg-raised" aria-labelledby="vision">
      <div className="container-lux reveal mx-auto flex max-w-[820px] flex-col items-center py-16 text-center lg:py-24">
        <Seal className="h-12 w-auto" />
        <p className="eyebrow mt-6 text-gold">{v.eyebrow}</p>
        <h2 id="vision" className="caps t-campaign mt-3">
          <Emphasis text={v.headline} />
        </h2>
        <p className="mt-6 max-w-[52ch] text-[16px] leading-relaxed text-muted">{v.body}</p>
        <Link href="/shop" className="btn btn-dark mt-9">
          Shop the collection
          <ArrowIcon size={14} />
        </Link>
      </div>
    </section>
  );
}

/** Compact promise for product pages: the watchword and the three pillars in one quiet panel. */
export async function PromiseNote() {
  const site = await getSite();
  const { watchword, pillars } = site.brand;
  return (
    <aside className="mt-6 border border-hairline bg-raised p-5" aria-label="The Posh Jewels promise">
      <div className="flex items-center gap-3">
        <Seal className="h-8 w-auto" />
        <div>
          <p className="eyebrow text-gold">The Posh Jewels promise</p>
          <p className="caps mt-1 text-[20px]">{watchword}</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2.5 border-t border-hairline pt-4">
        {pillars.map((p) => (
          <li key={p.title} className="flex gap-3 text-[13.5px] leading-relaxed text-muted">
            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-gold" aria-hidden />
            <span>
              <span className="text-ink">{p.title}.</span> {p.text}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/about#promise" className="link-arrow mt-4">
        Our promise <ArrowIcon size={13} />
      </Link>
    </aside>
  );
}
