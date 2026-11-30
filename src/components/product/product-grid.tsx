import type { Department, Product } from "@/lib/commerce/types";
import { ProductCard } from "./product-card";

/** Two columns on phones, three on tablets, four on desktop. Cards stretch so their actions align. */
export function ProductGrid({ products, departments, priorityCount = 0, badge }: { products: Product[]; departments: Department[]; priorityCount?: number; badge?: "bestseller" }) {
  const categoryName = (p: Product) => departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name;
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4 xl:gap-y-14">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} categoryName={categoryName(p)} priority={i < priorityCount} badge={badge} />
        </li>
      ))}
    </ul>
  );
}
