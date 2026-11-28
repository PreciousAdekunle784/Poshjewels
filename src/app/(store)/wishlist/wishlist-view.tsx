"use client";

import Link from "next/link";
import type { Product } from "@/lib/commerce/types";
import { useStore } from "@/components/state/store-state";
import { ProductCard } from "@/components/product/product-card";

export function WishlistView({ products, categoryNames }: { products: Product[]; categoryNames: Record<string, string | undefined> }) {
  const store = useStore();
  if (!store.ready) return <div className="min-h-[40vh]" />;
  const saved = store.wishlist.map((h) => products.find((p) => p.handle === h)).filter(Boolean) as Product[];
  if (!saved.length) {
    return (
      <div className="py-12">
        <p className="display text-[30px]">Nothing saved yet.</p>
        <p className="mt-2 text-stone">Tap the heart on any piece to keep it here.</p>
        <Link href="/new-arrivals" className="btn btn-dark mt-7">
          Shop new arrivals
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
      {saved.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} categoryName={categoryNames[p.id]} />
        </li>
      ))}
    </ul>
  );
}
