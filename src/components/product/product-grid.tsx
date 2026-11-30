import type { Department, Product } from "@/lib/commerce/types";
import { ProductCard } from "./product-card";

/** Two columns on phones, three on tablets, four on desktop. Cards stretch so their actions align. */
export function ProductGrid({ products, departments, priorityCount = 0, badge }: { products: Product[]; departments: Department[]; priorityCount?: number; badge?: "bestseller" }) {
  const categoryName = (p: Product) => departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name;
  return (
    <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 xl:grid-cols-4 xl:gap-5">
      {products.map((p, i) => (
        <li key={p.id} className="h-full">
          <ProductCard product={p} categoryName={categoryName(p)} priority={i < priorityCount} badge={badge} />
        </li>
      ))}
    </ul>
  );
}
