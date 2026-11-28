import type { Metadata } from "next";
import { commerce } from "@/lib/commerce";
import { readSort, type SearchParams } from "@/lib/params";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = { title: "New Arrivals", description: "The latest jewellery, hair and wristwatches at POSH JEWEL." };

export default async function NewArrivalsPage({ searchParams }: { searchParams: SearchParams }) {
  const sort = readSort(await searchParams) ?? "newest";
  const [products, departments] = await Promise.all([commerce.listProducts({ tag: "new", sort }), commerce.listDepartments()]);
  return (
    <CatalogView
      crumbs={[{ href: "/", label: "Home" }]}
      title="New Arrivals"
      description="The latest pieces across jewellery, hair and wristwatches."
      chips={[{ href: "/new-arrivals", label: "All", active: true }, ...departments.map((d) => ({ href: `/shop/${d.handle}`, label: d.name, active: false }))]}
      products={products}
      departments={departments}
    />
  );
}
