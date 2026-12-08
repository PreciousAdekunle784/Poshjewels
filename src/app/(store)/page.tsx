import { commerce } from "@/lib/commerce";
import type { Product } from "@/lib/commerce/types";
import { Faq, HairEdit, Hero, InstagramGallery, JewelEdit, ProductSection, ShopByCategory } from "@/components/home/sections";
import { BrandPromise, FamilyEditorial } from "@/components/brand/brand-sections";

/** Homepage product sections show only photographed products; placeholders stay in the catalogue. */
const photographed = (products: Product[]) => products.filter((p) => p.images[0]?.src);

/**
 * Homepage: hero (Quality & Durability) · shop by category · the Posh Jewels promise · the Jewel
 * Edit · the Hair Edit · new in · best sellers · one big family · FAQ (· Instagram once the account
 * is confirmed). The announcement bar, header and footer come from the store layout.
 */
export default async function HomePage() {
  const [departments, all, newIn, bestSellers] = await Promise.all([
    commerce.listDepartments(),
    commerce.listProducts(),
    commerce.listProducts({ tag: "new", sort: "newest" }),
    commerce.listProducts({ tag: "bestseller" }),
  ]);
  const counts = Object.fromEntries(departments.map((d) => [d.handle, all.filter((p) => p.department === d.handle).length]));
  const newest = photographed(newIn).slice(0, 8);
  // Best sellers never repeat what is already shown under New in.
  const best = photographed(bestSellers).filter((p) => !newest.some((n) => n.id === p.id)).slice(0, 8);

  return (
    <>
      <Hero />
      <ShopByCategory departments={departments} counts={counts} />
      <BrandPromise />
      <JewelEdit />
      <HairEdit />
      <ProductSection id="new-in" eyebrow="Just landed" title="New in" products={newest} departments={departments} viewAll={{ href: "/new-arrivals", label: "View all new in" }} />
      <ProductSection id="best-sellers" eyebrow="Most loved" title="Best sellers" products={best} departments={departments} viewAll={{ href: "/shop", label: "Shop the collection" }} tone="ivory" badge="bestseller" />
      <FamilyEditorial />
      <Faq />
      <InstagramGallery />
    </>
  );
}
