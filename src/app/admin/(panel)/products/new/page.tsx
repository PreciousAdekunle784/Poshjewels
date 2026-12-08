import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { categoryTree } from "@/lib/server/admin-data";
import { PageHeader } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/product-editor";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin("products");
  const tree = await categoryTree();
  return (
    <div>
      <PageHeader title="Add product" back={{ href: "/admin/products", label: "Products" }} />
      <ProductEditor
        categories={tree.map((d) => ({ id: d.id, name: d.name, children: d.children.map((c) => ({ id: c.id, name: c.name })) }))}
        initial={{ id: null, title: "", handle: "", description: "", details: [], specs: [], categoryId: 0, status: "draft", featured: false, newArrival: true, bestSeller: false, options: [], images: [], variants: [{ id: null, optionValues: {}, sku: null, price: 0, salePrice: null, stock: 0, lowStockThreshold: 3, active: true, reserved: 0 }] }}
      />
    </div>
  );
}
