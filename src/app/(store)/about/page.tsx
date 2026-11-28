import type { Metadata } from "next";
import Link from "next/link";
import { commerce } from "@/lib/commerce";
import { site } from "@/content/site";
import { BrandImage } from "@/components/ui/brand-image";
import { Emphasis } from "@/components/ui/section-header";
import { ArrowIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "About", description: "About POSH JEWEL: jewellery, hair and wristwatches, chosen to finish the look." };

/** Brand page. Copy describes the approach only — no founding story or claims until the brand supplies them. */
export default async function AboutPage() {
  const departments = await commerce.listDepartments();
  return (
    <div className="pb-20">
      <section className="container-lux grid gap-8 pt-8 lg:grid-cols-12 lg:items-end lg:pt-16">
        <div className="lg:col-span-7">
          <p className="eyebrow text-stone">{site.story.eyebrow}</p>
          <h1 className="display t-hero mt-3">
            <Emphasis text={site.story.headline} />
          </h1>
        </div>
        <p className="max-w-[44ch] text-[16px] leading-relaxed text-stone lg:col-span-4 lg:col-start-9">{site.story.body}</p>
      </section>
      <div className="container-lux mt-12 grid gap-3 sm:grid-cols-[1.4fr_1fr] lg:mt-16">
        <div className="relative aspect-[4/5] sm:aspect-auto sm:min-h-[560px]">
          <BrandImage asset={site.story.image} sizes="(min-width:640px) 58vw, 100vw" />
        </div>
        <div className="relative hidden aspect-[4/5] sm:block">
          <BrandImage asset={site.story.detail} sizes="40vw" />
        </div>
      </div>
      <section className="container-lux mt-20 lg:mt-28" aria-label="Departments">
        <ul className="grid gap-px bg-line sm:grid-cols-3">
          {departments.map((d) => (
            <li key={d.handle} className="bg-white p-6 lg:p-8">
              <p className="eyebrow text-stone">{d.tagline}</p>
              <p className="display mt-2 text-[34px]">{d.name}</p>
              <p className="mt-3 text-[14.5px] leading-relaxed text-stone">{d.description}</p>
              <Link href={`/shop/${d.handle}`} className="link-arrow mt-6">
                Shop {d.name.toLowerCase()} <ArrowIcon size={15} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
