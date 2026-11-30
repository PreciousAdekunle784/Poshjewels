import type { Metadata } from "next";
import { commerce } from "@/lib/commerce";
import { keepQuery, readFilters, readSort, type SearchParams } from "@/lib/params";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = { title: "Sale", description: "Reduced pieces at POSH JEWELS.", alternates: { canonical: "/sale" } };

/** Products that are genuinely reduced: only those with a compare-at price in the catalogue. */
export default async function SalePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sort = readSort(sp);
  const filters = readFilters(sp);
  const [products, departments] = await Promise.all([commerce.listProducts({ onSale: true, sort, ...filters }), commerce.listDepartments()]);
  return (
    <CatalogView
      crumbs={[{ href: "/", label: "Home" }]}
      title="Sale"
      description="Pieces with a reduced price. The original price is shown on each piece."
      products={products}
      departments={departments}
      query={keepQuery(sp)}
      filtered={Boolean(filters.inStock || filters.minPrice !== undefined || filters.maxPrice !== undefined)}
      emptyMessage={{ title: "No pieces are reduced right now.", body: "When something goes on sale it will appear here, with its original price shown." }}
    />
  );
}
