import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { commerce } from "@/lib/commerce";
import { keepQuery, readFilters, readSort, type SearchParams } from "@/lib/params";
import { CatalogView } from "@/components/catalog/catalog-view";

type Props = { params: Promise<{ department: string; category: string }>; searchParams: SearchParams };

async function load(p: Props["params"]) {
  const { department, category } = await p;
  const d = await commerce.getDepartment(department);
  const c = d?.categories.find((x) => x.handle === category);
  return d && c ? { d, c } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  return r ? { title: `${r.c.name} · ${r.d.name}`, description: r.c.description } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const r = await load(params);
  if (!r) notFound();
  const { d, c } = r;
  const sp = await searchParams;
  const sort = readSort(sp);
  const filters = readFilters(sp);
  const [products, departments] = await Promise.all([commerce.listProducts({ department: d.handle, category: c.handle, sort, ...filters }), commerce.listDepartments()]);
  return (
    <CatalogView
      crumbs={[
        { href: "/", label: "Home" },
        { href: `/shop/${d.handle}`, label: d.name },
      ]}
      title={c.name}
      eyebrow={d.name}
      banner={c.image}
      description={c.description}
      chips={[{ href: `/shop/${d.handle}`, label: "All", active: false }, ...d.categories.map((x) => ({ href: `/shop/${d.handle}/${x.handle}`, label: x.name, active: x.handle === c.handle }))]}
      products={products}
      departments={departments}
      query={keepQuery(sp)}
      filtered={Boolean(filters.inStock || filters.minPrice !== undefined || filters.maxPrice !== undefined)}
    />
  );
}
