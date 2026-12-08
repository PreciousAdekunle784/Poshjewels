import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { categoryTree } from "@/lib/server/admin-data";
import { Card, PageHeader } from "@/components/admin/ui";
import { CategoryForm } from "./category-form";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin("products");
  const tree = await categoryTree();
  const counts = await db.select({ id: schema.products.categoryId, n: sql<number>`count(*)::int` }).from(schema.products).groupBy(schema.products.categoryId);
  const n = (id: number) => counts.find((c) => c.id === id)?.n ?? 0;
  return (
    <div className="space-y-5">
      <PageHeader title="Categories" back={{ href: "/admin/products", label: "Products" }} description="Departments appear in the website's navigation; categories sit under them. Changes are live immediately." />
      {tree.map((d) => (
        <Card key={d.id} title={<span>{d.name} <span className="font-normal text-neutral-500">· department</span></span>}>
          <CategoryForm cat={d} />
          <div className="mt-5 grid gap-3 border-t border-adm-line pt-5 lg:grid-cols-2">
            {d.children.map((c) => (
              <details key={c.id} className="rounded-lg border border-adm-line">
                <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[13.5px]">
                  <span className="font-medium">{c.name}{!c.active && <span className="ml-2 text-neutral-500">(hidden)</span>}</span>
                  <span className="text-neutral-500">{n(c.id)} product{n(c.id) === 1 ? "" : "s"}</span>
                </summary>
                <div className="border-t border-adm-line p-4"><CategoryForm cat={c} canDelete={n(c.id) === 0} /></div>
              </details>
            ))}
            <details className="rounded-lg border border-dashed border-adm-line">
              <summary className="cursor-pointer px-4 py-3 text-[13.5px] font-medium text-gold-deep">+ Add a category to {d.name}</summary>
              <div className="border-t border-adm-line p-4"><CategoryForm parentId={d.id} /></div>
            </details>
          </div>
        </Card>
      ))}
    </div>
  );
}
