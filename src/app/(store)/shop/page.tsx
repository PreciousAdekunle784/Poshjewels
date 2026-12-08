import type { Metadata } from "next";
import { commerce } from "@/lib/commerce";
import { keepQuery, readFilters, readSort, type SearchParams } from "@/lib/params";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = { title: "Shop the collection", description: "Jewellery, hair and wristwatches at POSH JEWELS.", alternates: { canonical: "/shop" } };

/** The whole collection, with department chips, filters and sorting. */
export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sort = readSort(sp);
  const filters = readFilters(sp);
  const [products, departments] = await Promise.all([commerce.listProducts({ sort, ...filters }), commerce.listDepartments()]);
  return (
    <CatalogView
      crumbs={[{ href: "/", label: "Home" }]}
      title="The collection"
      description="Every piece across jewellery, hair and wristwatches, each chosen for quality and durability."
      chips={[{ href: "/shop", label: "All", active: true }, ...departments.map((d) => ({ href: `/shop/${d.handle}`, label: d.name, active: false }))]}
      products={products}
      departments={departments}
      query={keepQuery(sp)}
      emptyMessage={{ title: "The collection is being prepared", body: "New pieces are being added now. In the meantime, discover the story behind Posh Jewels." }}
      emptyAction={{ href: "/about", label: "Discover our story" }}
      filtered={Boolean(filters.inStock || filters.minPrice !== undefined || filters.maxPrice !== undefined)}
    />
  );
}
