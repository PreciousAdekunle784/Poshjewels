import Link from "next/link";
import { Suspense } from "react";
import type { Department, Product } from "@/lib/commerce/types";
import { ProductGrid } from "@/components/product/product-grid";
import { SortSelect } from "./sort-select";
import { FilterControl } from "./filter-control";

type Crumb = { href: string; label: string };
type Chip = { href: string; label: string; active: boolean };

/** Shared catalogue layout: breadcrumb, title, category chips, sort, and the product grid. */
export function CatalogView({
  crumbs,
  title,
  description,
  chips,
  products,
  departments,
  query = "",
  filtered = false,
}: {
  crumbs: Crumb[];
  title: string;
  description?: string;
  chips?: Chip[];
  products: Product[];
  departments: Department[];
  /** Current sort/filter query string ("?sort=…"), carried across category chips. */
  query?: string;
  /** True when availability or price filters are applied (changes the empty state). */
  filtered?: boolean;
}) {
  return (
    <div className="container-lux pb-20 pt-6 lg:pt-10">
      <nav aria-label="Breadcrumb" className="text-[12.5px] text-stone">
        <ol className="flex flex-wrap items-center gap-2">
          {crumbs.map((c) => (
            <li key={c.href} className="flex items-center gap-2">
              <Link href={c.href} className="hover:text-obsidian">
                {c.label}
              </Link>
              <span aria-hidden>/</span>
            </li>
          ))}
          <li aria-current="page" className="text-obsidian">
            {title}
          </li>
        </ol>
      </nav>
      <header className="mt-5 grid gap-3 lg:mt-8 lg:grid-cols-12 lg:items-end">
        <h1 className="display t-title lg:col-span-7">{title}</h1>
        {description && <p className="max-w-[46ch] text-stone lg:col-span-4 lg:col-start-9">{description}</p>}
      </header>

      <div className="sticky top-[60px] z-20 -mx-4 mt-7 flex items-center justify-between gap-4 border-y border-line bg-white px-4 lg:static lg:mx-0 lg:mt-10 lg:px-0">
        {chips && chips.length > 0 ? (
          <ul className="no-scrollbar -my-px flex min-w-0 gap-2 overflow-x-auto py-3">
            {chips.map((c) => (
              <li key={c.href} className="shrink-0">
                <Link
                  href={c.href + query}
                  aria-current={c.active ? "page" : undefined}
                  className={`block rounded-full border px-4 py-1.5 text-[13px] transition-colors ${c.active ? "border-obsidian bg-obsidian text-ivory" : "border-line hover:border-obsidian"}`}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <span className="py-3 text-[13px] text-stone">
            {products.length} {products.length === 1 ? "piece" : "pieces"}
          </span>
        )}
        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          {chips && (
            <span className="hidden text-[13px] text-stone xl:inline">
              {products.length} {products.length === 1 ? "piece" : "pieces"}
            </span>
          )}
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
        <span className="text-[13px] text-stone">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
        </span>
        <Suspense fallback={null}>
          <SortSelect />
        </Suspense>
      </div>
      <div className="mt-6 lg:mt-10">
        {products.length ? (
          <ProductGrid products={products} departments={departments} priorityCount={4} />
        ) : (
          <div className="py-20 text-center">
            {filtered ? (
              <>
                <p className="display text-[30px]">Nothing matches these filters.</p>
                <p className="mt-2 text-stone">Try a different price, or include pieces that are sold out.</p>
              </>
            ) : (
              <>
                <p className="display text-[30px]">Pieces are on their way.</p>
                <p className="mt-2 text-stone">This category is being stocked. Explore the rest of the collection in the meantime.</p>
                <Link href="/new-arrivals" className="btn btn-outline mt-7">
                  See new arrivals
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
