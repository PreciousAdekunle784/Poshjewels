import type { Metadata } from "next";
import { commerce } from "@/lib/commerce";
import { WishlistView } from "./wishlist-view";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const [products, departments] = await Promise.all([commerce.listProducts(), commerce.listDepartments()]);
  const categoryNames = Object.fromEntries(products.map((p) => [p.id, departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name]));
  return (
    <div className="container-lux pb-20 pt-8 lg:pt-14">
      <h1 className="caps t-campaign">Wishlist</h1>
      <p className="mb-9 mt-2 text-muted">Saved on this device.</p>
      <WishlistView products={products} categoryNames={categoryNames} />
    </div>
  );
}
