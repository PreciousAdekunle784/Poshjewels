import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { commerce } from "@/lib/commerce";
import { BrandImage } from "@/components/ui/brand-image";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeader } from "@/components/ui/section-header";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await commerce.getProduct((await params).handle);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function ProductPage({ params }: Props) {
  const product = await commerce.getProduct((await params).handle);
  if (!product) notFound();
  const [departments, related] = await Promise.all([
    commerce.listDepartments(),
    commerce.listProducts({ department: product.department, excludeHandle: product.handle, limit: 4 }),
  ]);
  const dept = departments.find((d) => d.handle === product.department);
  const cat = dept?.categories.find((c) => c.handle === product.category);

  return (
    <div className="pb-16">
      <div className="container-lux pt-5 lg:pt-8">
        <nav aria-label="Breadcrumb" className="text-[12.5px] text-stone">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-obsidian">
                Home
              </Link>
            </li>
            {dept && (
              <li className="flex items-center gap-2">
                <span aria-hidden>/</span>
                <Link href={`/shop/${dept.handle}`} className="hover:text-obsidian">
                  {dept.name}
                </Link>
              </li>
            )}
            {dept && cat && (
              <li className="flex items-center gap-2">
                <span aria-hidden>/</span>
                <Link href={`/shop/${dept.handle}/${cat.handle}`} className="hover:text-obsidian">
                  {cat.name}
                </Link>
              </li>
            )}
          </ol>
        </nav>
      </div>

      <div className="container-lux mt-5 grid gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
        {/* Gallery: swipe on phones, stacked on desktop */}
        <div className="-mx-4 md:-mx-8 lg:col-span-7 lg:mx-0">
          <ul className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto lg:grid lg:grid-cols-1 lg:gap-4 lg:overflow-visible">
            {product.images.map((img, i) => (
              <li key={i} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-ivory">
                <BrandImage asset={img} sizes="(min-width:1024px) 55vw, 100vw" priority={i === 0} />
              </li>
            ))}
          </ul>
          {product.images.length > 1 && <p className="mt-2 px-4 text-[12px] text-stone md:px-8 lg:hidden">Swipe for {product.images.length} images</p>}
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-[108px]">
            {cat && <p className="eyebrow text-stone">{cat.name}</p>}
            <h1 className="display t-title mt-2">{product.title}</h1>
            {product.isPlaceholder && (
              <p className="mt-4 border-l-2 border-gold pl-3 text-[12.5px] leading-relaxed text-stone">Development sample: name, price and image are placeholders, not a real POSH JEWEL product.</p>
            )}
            <PurchasePanel product={product} />
            <div className="mt-10 border-t border-line">
              <details open className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[14.5px] font-medium [&::-webkit-details-marker]:hidden">
                  Description
                  <span className="text-[18px] leading-none transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-5 text-[14.5px] leading-relaxed text-stone">{product.description}</p>
              </details>
              {product.details.length > 0 && (
                <details className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[14.5px] font-medium [&::-webkit-details-marker]:hidden">
                    Details
                    <span className="text-[18px] leading-none transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <ul className="list-disc pb-5 pl-5 text-[14.5px] leading-relaxed text-stone">
                    {product.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-lux mt-20 lg:mt-28" aria-labelledby="related">
          <SectionHeader id="related" eyebrow="You may also like" title={`More ${dept?.name.toLowerCase() ?? "pieces"}`} href={dept ? `/shop/${dept.handle}` : undefined} />
          <ProductGrid products={related} departments={departments} />
        </section>
      )}
    </div>
  );
}
