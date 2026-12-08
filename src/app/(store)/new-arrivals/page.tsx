import type { Metadata } from "next";
import { commerce } from "@/lib/commerce";
import { keepQuery, readFilters, readSort, type SearchParams } from "@/lib/params";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = { title: "New arrivals", description: "The latest jewellery, hair and wristwatches at POSH JEWELS." };

export default async function NewArrivalsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sort = readSort(sp) ?? "newest";
  const filters = readFilters(sp);
  const [products, departments] = await Promise.all([commerce.listProducts({ tag: "new", sort, ...filters }), commerce.listDepartments()]);
  return (
    <CatalogView
      crumbs={[{ href: "/", label: "Home" }]}
      title="New arrivals"
      description="The latest pieces across jewellery, hair and wristwatches."
      chips={[{ href: "/new-arrivals", label: "All", active: true }, ...departments.map((d) => ({ href: `/shop/${d.handle}`, label: d.name, active: false }))]}
      products={products}
      departments={departments}
      emptyMessage={{ title: "New pieces are on their way", body: "Our latest jewellery, hair and watches will appear here as soon as they arrive." }}
      filtered={Boolean(filters.inStock || filters.minPrice !== undefined || filters.maxPrice !== undefined)}
    />
  );
}
