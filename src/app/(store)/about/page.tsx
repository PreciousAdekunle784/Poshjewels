import type { Metadata } from "next";
import Link from "next/link";
import { commerce } from "@/lib/commerce";
import { getSite } from "@/lib/server/content";
import { BrandImage } from "@/components/ui/brand-image";
import { Emphasis } from "@/components/ui/section-header";
import { ArrowIcon } from "@/components/ui/icons";
import { BrandPromise, BrandVision, FamilyEditorial, WhyChooseUs } from "@/components/brand/brand-sections";

export const metadata: Metadata = {
  title: "Our story",
  description: "For almost a decade, POSH JEWELS has brought exquisite jewellery, wristwatches and accessories to its customers, built on two words: quality and durability.",
  alternates: { canonical: "/about" },
};

/**
 * Our story. Content comes from the client's brand document (see `site.about` and `site.brand`):
 * the story · our promise · what we offer · why choose us · our customer philosophy · our vision.
 */
export default async function AboutPage() {
  const site = await getSite();
  const departments = await commerce.listDepartments();
  const { about } = site;
  return (
    <div>
      {/* Story */}
      <section className="container-lux grid gap-10 pb-16 pt-8 lg:grid-cols-12 lg:gap-8 lg:pb-24 lg:pt-16">
        <div className="lg:col-span-6">
          <p className="eyebrow text-gold">{about.eyebrow}</p>
          <h1 className="caps t-hero mt-3">
            <Emphasis text={about.headline} />
          </h1>
          <p className="mt-6 max-w-[40ch] font-serif text-[22px] leading-snug text-ink/90 lg:text-[26px]">{about.intro}</p>
          <div className="mt-8 max-w-[58ch] space-y-5 text-[15.5px] leading-relaxed text-muted">
            {about.story.map((para) => (
              <p key={para.slice(0, 24)}>{para}</p>
            ))}
          </div>
          <blockquote className="mt-10 border-l-2 border-gold pl-5">
            <p className="font-serif text-[22px] italic leading-snug text-champagne lg:text-[25px]">&ldquo;{about.quote}&rdquo;</p>
            <footer className="eyebrow mt-3 text-muted">{site.name}</footer>
          </blockquote>
        </div>
        <div className="relative self-start lg:sticky lg:top-36 lg:col-span-5 lg:col-start-8">
          <div className="reveal-media relative ml-auto aspect-[4/5] w-[88%] overflow-hidden bg-smoke">
            <BrandImage asset={about.image} sizes="(min-width:1024px) 38vw, 88vw" priority />
          </div>
          <div className="reveal-media absolute -bottom-8 left-0 aspect-[3/4] w-[40%] overflow-hidden bg-smoke outline outline-[6px] outline-ground">
            <BrandImage asset={about.detail} sizes="(min-width:1024px) 16vw, 40vw" />
          </div>
        </div>
      </section>

      {/* Our promise */}
      <BrandPromise withLink={false} />

      {/* What we offer */}
      <section className="container-lux py-16 lg:py-24" aria-labelledby="offer">
        <div className="reveal max-w-[640px]">
          <p className="eyebrow text-gold">What we offer</p>
          <h2 id="offer" className="caps t-section mt-2.5">
            Jewellery, watches &amp; <em>accessories</em>
          </h2>
        </div>
        <ul className="mt-10 grid gap-px bg-hairline sm:grid-cols-3">
          {departments.map((d) => (
            <li key={d.handle} className="flex flex-col bg-ground p-6 lg:p-8">
              <p className="eyebrow text-gold">{d.tagline}</p>
              <p className="caps mt-2 text-[30px]">{d.handle === "wristwatches" ? "Watches" : d.name}</p>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{d.description}</p>
              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-[13.5px]">
                {d.categories.map((c) => (
                  <li key={c.handle}>
                    <Link href={`/shop/${d.handle}/${c.handle}`} className="text-ink/80 underline-offset-4 hover:text-ink hover:underline">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/shop/${d.handle}`} className="link-arrow mt-auto self-start pt-7">
                Shop {d.handle === "wristwatches" ? "watches" : d.name.toLowerCase()} <ArrowIcon size={14} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="border-t border-hairline">
        <WhyChooseUs />
      </div>
      <FamilyEditorial showStoryLink={false} />
      <BrandVision />
    </div>
  );
}
