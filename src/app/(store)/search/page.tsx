import type { Metadata } from "next";
import Link from "next/link";
import { commerce } from "@/lib/commerce";
import type { SearchParams } from "@/lib/params";
import { SearchBox } from "@/components/catalog/search-box";
import { ProductGrid } from "@/components/product/product-grid";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 80) ?? "";
  const [departments, results] = await Promise.all([commerce.listDepartments(), q ? commerce.listProducts({ query: q }) : Promise.resolve([])]);
  return (
    <div className="container-lux pb-20 pt-8 lg:pt-14">
      <h1 className="display t-title">{q ? <>Results for &ldquo;{q}&rdquo;</> : "Search"}</h1>
      <div className="mt-6 max-w-2xl">
        <SearchBox initial={q} />
      </div>
      {!q ? (
        <div className="mt-10">
          <p className="eyebrow text-stone">Browse</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {departments.flatMap((d) => d.categories.map((c) => ({ d, c }))).map(({ d, c }) => (
              <li key={`${d.handle}/${c.handle}`}>
                <Link href={`/shop/${d.handle}/${c.handle}`} className="block border border-line px-3.5 py-2 text-[13.5px] transition-colors hover:border-obsidian">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : results.length ? (
        <div className="mt-10">
          <p className="mb-6 text-[13.5px] text-stone">{results.length} {results.length === 1 ? "piece" : "pieces"}</p>
          <ProductGrid products={results} departments={departments} />
        </div>
      ) : (
        <p className="mt-10 text-stone">Nothing matches &ldquo;{q}&rdquo;. Try a broader word, like &ldquo;gold&rdquo;, &ldquo;wig&rdquo; or &ldquo;watch&rdquo;.</p>
      )}
    </div>
  );
}
