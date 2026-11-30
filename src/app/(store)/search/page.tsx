import type { Metadata } from "next";
import Link from "next/link";
import { commerce } from "@/lib/commerce";
import { readFilters, readSort, type SearchParams } from "@/lib/params";
import { SearchBox } from "@/components/catalog/search-box";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

/** Search: results use the catalogue layout, so filters and sorting work exactly as on category pages. */
export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 80) ?? "";
  const sort = readSort(sp);
  const filters = readFilters(sp);
  const [departments, results] = await Promise.all([commerce.listDepartments(), q ? commerce.listProducts({ query: q, sort, ...filters }) : Promise.resolve([])]);

  if (q) {
    return (
      <CatalogView
        crumbs={[{ href: "/", label: "Home" }]}
        title={<>Results for &ldquo;{q}&rdquo;</>}
        products={results}
        departments={departments}
        filtered={Boolean(filters.inStock || filters.minPrice !== undefined || filters.maxPrice !== undefined)}
        emptyMessage={{ title: `Nothing matches “${q}”`, body: "Try a broader word, like “gold”, “wig” or “watch”, or browse a category below." }}
      >
        <div className="mt-6 max-w-2xl">
          <SearchBox initial={q} />
        </div>
      </CatalogView>
    );
  }

  return (
    <div className="container-lux pb-20 pt-8 lg:pt-14">
      <h1 className="caps t-campaign">Search</h1>
      <div className="mt-6 max-w-2xl">
        <SearchBox initial="" />
      </div>
      <div className="mt-12 grid gap-10 md:grid-cols-3">
        {departments.map((d) => (
          <section key={d.handle} aria-labelledby={`browse-${d.handle}`}>
            <h2 id={`browse-${d.handle}`} className="eyebrow text-gold">
              {d.name}
            </h2>
            <ul className="mt-4 grid gap-1 border-t border-hairline">
              {d.categories.map((c) => (
                <li key={c.handle} className="border-b border-hairline">
                  <Link href={`/shop/${d.handle}/${c.handle}`} className="flex items-center justify-between py-3 text-[15px] transition-colors hover:text-muted">
                    {c.name}
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
