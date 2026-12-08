import Link from "next/link";
import { Suspense } from "react";
import type { Department, ImageAsset, Product } from "@/lib/commerce/types";
import { ProductGrid } from "@/components/product/product-grid";
import { BrandImage } from "@/components/ui/brand-image";
import { SortSelect } from "./sort-select";
import { FilterControl } from "./filter-control";

type Crumb = { href: string; label: string };
type Chip = { href: string; label: string; active: boolean };

/**
 * Shared catalogue layout: header (with a campaign banner for departments and categories),
 * category chips, a sticky toolbar with count, filter and sort, then the product grid.
 */
export function CatalogView({
  crumbs,
  title,
  description,
  eyebrow,
  banner,
  chips,
  products,
  departments,
  query = "",
  filtered = false,
  emptyMessage,
  emptyAction = { href: "/shop", label: "Shop the collection" },
  children,
}: {
  crumbs: Crumb[];
  title: React.ReactNode;
  description?: string;
  eyebrow?: string;
  /** Campaign image for department and category pages. */
  banner?: ImageAsset;
  chips?: Chip[];
  products: Product[];
  departments: Department[];
  /** Current sort/filter query string ("?sort=…"), carried across category chips. */
  query?: string;
  /** True when availability or price filters are applied (changes the empty state). */
  filtered?: boolean;
  emptyMessage?: { title: string; body: string };
  /** Where the empty state sends shoppers next. */
  emptyAction?: { href: string; label: string };
  /** Extra content under the title (e.g. the search box). */
  children?: React.ReactNode;
}) {
  const count = `${products.length} ${products.length === 1 ? "piece" : "pieces"}`;
  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
      <ol className="flex flex-wrap items-center gap-2">
        {crumbs.map((c) => (
          <li key={c.href} className="flex items-center gap-2">
            <Link href={c.href} className="hover:text-ink">
              {c.label}
            </Link>
            <span aria-hidden>/</span>
          </li>
        ))}
        <li aria-current="page" className="text-ink">
          {typeof title === "string" ? title : "Search"}
        </li>
      </ol>
    </nav>
  );

  return (
    <div className="pb-20">
      {banner ? (
        // Department / category: a campaign band — words on ivory, photograph alongside.
        <header className="bg-raised">
          <div className="grid lg:grid-cols-12">
            <div className="relative aspect-[16/8] overflow-hidden bg-smoke sm:aspect-[16/6] lg:order-2 lg:col-span-7 lg:aspect-auto lg:min-h-[340px]">
              <BrandImage asset={banner} sizes="(min-width:1024px) 58vw, 100vw" priority className="hero-media" />
            </div>
            <div className="container-lux flex flex-col justify-center py-7 lg:order-1 lg:col-span-5 lg:max-w-none lg:py-12 lg:pl-[max(56px,calc((100vw-1440px)/2+56px))] lg:pr-12">
              {breadcrumb}
              {eyebrow && <p className="eyebrow mt-6 text-gold lg:mt-10">{eyebrow}</p>}
              <h1 className={`caps t-campaign ${eyebrow ? "mt-2.5" : "mt-6 lg:mt-10"}`}>{title}</h1>
              {description && <p className="mt-4 max-w-[42ch] leading-relaxed text-muted">{description}</p>}
            </div>
          </div>
        </header>
      ) : (
        <header className="container-lux pt-6 lg:pt-10">
          {breadcrumb}
          <div className="mt-6 grid gap-3 lg:mt-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              {eyebrow && <p className="eyebrow mb-2.5 text-gold">{eyebrow}</p>}
              <h1 className="caps t-campaign">{title}</h1>
            </div>
            {description && <p className="max-w-[46ch] text-muted lg:col-span-4 lg:col-start-9">{description}</p>}
          </div>
          {children}
        </header>
      )}

      <div className="container-lux">
        <div className="sticky top-[56px] z-20 -mx-4 mt-6 flex items-center justify-between gap-4 border-b border-hairline bg-ground px-4 md:-mx-8 md:px-8 lg:static lg:mx-0 lg:mt-8 lg:border-t lg:px-0">
          {chips && chips.length > 0 ? (
            <ul className="no-scrollbar -my-px flex min-w-0 gap-2 overflow-x-auto py-3">
              {chips.map((c) => (
                <li key={c.href} className="shrink-0">
                  <Link
                    href={c.href + query}
                    aria-current={c.active ? "page" : undefined}
                    className={`block rounded-full border px-4 py-2 text-[11.5px] font-medium uppercase tracking-[0.12em] transition-colors ${c.active ? "border-ink bg-ink text-ground" : "border-hairline hover:border-ink"}`}
                  >
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <span className="py-3.5 text-[13px] text-muted">{count}</span>
          )}
          <div className="flex shrink-0 items-center gap-4 sm:gap-6">
            {chips && <span className="hidden text-[13px] text-muted xl:inline">{count}</span>}
            <Suspense fallback={null}>
              <FilterControl resultCount={products.length} />
            </Suspense>
            <span className="hidden sm:inline">
              <Suspense fallback={null}>
                <SortSelect />
              </Suspense>
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between sm:hidden">
          <span className="text-[13px] text-muted">{chips && chips.length > 0 ? count : ""}</span>
          <Suspense fallback={null}>
            <SortSelect />
          </Suspense>
        </div>

        <div className="mt-6 lg:mt-10">
          {products.length ? (
            <ProductGrid products={products} departments={departments} priorityCount={banner ? 0 : 4} />
          ) : (
            <div className="py-20 text-center">
              {filtered ? (
                <>
                  <p className="caps text-[28px]">Nothing matches these filters</p>
                  <p className="mt-3 text-muted">Try a different price, or include pieces that are sold out.</p>
                </>
              ) : (
                <>
                  <p className="caps text-[28px]">{emptyMessage?.title ?? "Pieces are on their way"}</p>
                  <p className="mx-auto mt-3 max-w-[48ch] text-muted">{emptyMessage?.body ?? "This category is being stocked. Explore the rest of the collection in the meantime."}</p>
                </>
              )}
              <Link href={filtered ? "/new-arrivals" : emptyAction.href} className="btn btn-outline mt-8">
                {filtered ? "Explore new in" : emptyAction.label}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
