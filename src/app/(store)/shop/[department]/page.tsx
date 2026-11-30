import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { commerce } from "@/lib/commerce";
import { keepQuery, readFilters, readSort, type SearchParams } from "@/lib/params";
import { CatalogView } from "@/components/catalog/catalog-view";

type Props = { params: Promise<{ department: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await commerce.getDepartment((await params).department);
  return d ? { title: d.name, description: d.description } : {};
}

export default async function DepartmentPage({ params, searchParams }: Props) {
  const d = await commerce.getDepartment((await params).department);
  if (!d) notFound();
  const sp = await searchParams;
  const sort = readSort(sp);
  const filters = readFilters(sp);
  const [products, departments] = await Promise.all([commerce.listProducts({ department: d.handle, sort, ...filters }), commerce.listDepartments()]);
  return (
    <CatalogView
      crumbs={[{ href: "/", label: "Home" }]}
      title={d.name}
      eyebrow={d.tagline}
      banner={d.image}
      description={d.description}
      chips={[{ href: `/shop/${d.handle}`, label: "All", active: true }, ...d.categories.map((c) => ({ href: `/shop/${d.handle}/${c.handle}`, label: c.name, active: false }))]}
      products={products}
      departments={departments}
      query={keepQuery(sp)}
      filtered={Boolean(filters.inStock || filters.minPrice !== undefined || filters.maxPrice !== undefined)}
    />
  );
}
