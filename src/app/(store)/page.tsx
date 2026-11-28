import { commerce } from "@/lib/commerce";
import type { Product } from "@/lib/commerce/types";
import { BrandStory, HairCollection, Hero, InstagramGallery, JewelleryCollection, NewArrivals, WatchCollection } from "@/components/home/sections";
import { ProductRail } from "@/components/home/product-rail";

/** Homepage rails show only products that have photography; placeholders stay in the catalogue. */
const photographed = (products: Product[]) => products.filter((p) => p.images[0]?.src);

/**
 * Homepage: hero (offer + department index) → 01 jewellery → new arrivals → 02 hair → best sellers →
 * 03 wristwatches → brand story → Instagram (only once the account is confirmed). The announcement
 * bar, header and footer (with the newsletter) come from the store layout.
 */
export default async function HomePage() {
  const [departments, newArrivals, bestSellers] = await Promise.all([
    commerce.listDepartments(),
    commerce.listProducts({ tag: "new", sort: "newest" }),
    commerce.listProducts({ tag: "bestseller" }),
  ]);
  const categoryName = (p: Product) => departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name;
  const best = photographed(bestSellers).slice(0, 10);
  const dept = (handle: string) => departments.find((d) => d.handle === handle);
  const jewellery = dept("jewellery");
  const hair = dept("hair");
  const watches = dept("wristwatches");

  return (
    <>
      <Hero departments={departments} />
      {jewellery && <JewelleryCollection department={jewellery} departments={departments} />}
      <NewArrivals products={photographed(newArrivals).slice(0, 8)} departments={departments} />
      {hair && <HairCollection department={hair} departments={departments} />}
      <ProductRail id="best-sellers" eyebrow="Most loved" title="Best sellers" products={best} categoryNames={Object.fromEntries(best.map((p) => [p.id, categoryName(p)]))} />
      {watches && <WatchCollection department={watches} departments={departments} />}
      <BrandStory />
      <InstagramGallery />
    </>
  );
}
