import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { commerce } from "@/lib/commerce";
import { ProductGallery } from "@/components/product/product-gallery";
import { PromiseNote } from "@/components/brand/brand-sections";
import { ProductReviews } from "@/components/product/reviews";
import { productReviewSummary } from "@/lib/server/actions/reviews";
import { releaseExpired } from "@/lib/server/inventory";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeader, ViewAll } from "@/components/ui/section-header";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await commerce.getProduct((await params).handle);
  if (!p) return {};
  const image = p.images.find((i) => i.src);
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: `/products/${p.handle}` },
    // Development samples are kept out of search results.
    robots: p.isPlaceholder ? { index: false } : undefined,
    openGraph: image?.src ? { images: [{ url: image.src, alt: image.alt }] } : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  await releaseExpired();
  const product = await commerce.getProduct((await params).handle);
  if (!product) notFound();
  const reviewData = await productReviewSummary(Number(product.id));
  const [departments, related] = await Promise.all([
    commerce.listDepartments(),
    commerce.listProducts({ department: product.department, excludeHandle: product.handle, limit: 4 }),
  ]);
  const dept = departments.find((d) => d.handle === product.department);
  const cat = dept?.categories.find((c) => c.handle === product.category);

  // Structured data only for real catalogue products, never for development samples.
  const jsonLd = product.isPlaceholder
    ? null
    : {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        description: product.description,
        image: product.images.filter((i) => i.src).map((i) => i.src),
        ...(reviewData.count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviewData.average!.toFixed(1), reviewCount: reviewData.count } } : {}),
        offers: product.variants.map((v) => ({
          "@type": "Offer",
          sku: v.sku,
          price: v.price.amount,
          priceCurrency: v.price.currency,
          availability: v.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        })),
      };

  return (
    <div className="pb-16">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <div className="container-lux pt-5 lg:pt-8">
        <nav aria-label="Breadcrumb" className="text-[12.5px] text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            {dept && (
              <li className="flex items-center gap-2">
                <span aria-hidden>/</span>
                <Link href={`/shop/${dept.handle}`} className="hover:text-ink">
                  {dept.name}
                </Link>
              </li>
            )}
            {dept && cat && (
              <li className="flex items-center gap-2">
                <span aria-hidden>/</span>
                <Link href={`/shop/${dept.handle}/${cat.handle}`} className="hover:text-ink">
                  {cat.name}
                </Link>
              </li>
            )}
          </ol>
        </nav>
      </div>

      <div className="container-lux mt-5 grid gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-14">
        <div className="-mx-4 md:-mx-8 lg:col-span-7 lg:mx-0">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-[132px]">
            {cat && <p className="eyebrow text-gold">{cat.name}</p>}
            <h1 className="display t-title mt-1">{product.title}</h1>
            <PurchasePanel product={product} />
            <PromiseNote />
            {product.isPlaceholder && (
              <p className="mt-6 border-l-2 border-gold pl-3 text-[12.5px] leading-relaxed text-muted">
                Development sample: the name, price, options and specification are placeholders, and the photograph is temporary stock photography. This is not a real POSH JEWELS product.
              </p>
            )}
            <div className="mt-8 border-t border-hairline">
              <Accordion title="Description" open>
                <p>{product.description}</p>
                {product.details.length > 0 && (
                  <ul className="mt-3 list-disc pl-5">
                    {product.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
              </Accordion>
              {product.specs.length > 0 && (
                <Accordion title="Specifications">
                  <dl className="divide-y divide-hairline">
                    {product.specs.map((s) => (
                      <div key={s.label} className="grid grid-cols-[minmax(110px,40%)_1fr] gap-4 py-2.5">
                        <dt className="text-muted">{s.label}</dt>
                        <dd className="text-ink">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Accordion>
              )}
              <Accordion title="Delivery & returns">
                <p>Delivery options, costs and the returns policy will be confirmed when online ordering opens. Checkout isn&rsquo;t open yet, so no orders are being taken.</p>
                <p className="mt-3">
                  <Link href="/delivery" className="text-ink underline underline-offset-4">
                    Delivery
                  </Link>
                  <span className="mx-2" aria-hidden>
                    ·
                  </span>
                  <Link href="/returns" className="text-ink underline underline-offset-4">
                    Returns
                  </Link>
                </p>
              </Accordion>
            </div>
          </div>
        </div>
      </div>

      <ProductReviews productId={Number(product.id)} reviews={reviewData.reviews} average={reviewData.average} />

      {related.length > 0 && (
        <section className="container-lux mt-20 lg:mt-28" aria-labelledby="related">
          <SectionHeader id="related" eyebrow="You may also like" title={`More ${dept?.handle === "wristwatches" ? "watches" : (dept?.name.toLowerCase() ?? "pieces")}`} align="center" />
          <ProductGrid products={related} departments={departments} />
          {dept && <ViewAll href={`/shop/${dept.handle}`} label={`Shop all ${dept.name.toLowerCase()}`} />}
        </section>
      )}
    </div>
  );
}

function Accordion({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="accordion group border-b border-hairline">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[11.5px] font-medium uppercase tracking-[0.14em] [&::-webkit-details-marker]:hidden">
        {title}
        <span className="relative h-3 w-3" aria-hidden>
          <span className="absolute left-0 top-1/2 h-px w-3 bg-current" />
          <span className="absolute left-1/2 top-0 h-3 w-px bg-current transition-transform duration-300 group-open:scale-y-0" />
        </span>
      </summary>
      <div className="pb-5 text-[14.5px] leading-relaxed text-muted">{children}</div>
    </details>
  );
}
