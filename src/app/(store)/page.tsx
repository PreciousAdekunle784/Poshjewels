import { commerce } from "@/lib/commerce";
import { stock } from "@/lib/temp-photo";
import { BrandStory, Hero, HairCampaign, InstagramGallery, JewelleryCampaign, NewArrivals, WatchCampaign } from "@/components/home/sections";
import { CategoryTabs } from "@/components/home/category-tabs";
import { ProductRail } from "@/components/home/product-rail";

/**
 * Homepage. The announcement bar, header and footer (with the newsletter) come from the store layout.
 * Hero · shop by category · jewellery campaign · new arrivals · hair campaign · best sellers ·
 * wristwatches campaign · brand story · Instagram.
 */
export default async function HomePage() {
  const [departments, newArrivals, bestSellers] = await Promise.all([
    commerce.listDepartments(),
    commerce.listProducts({ tag: "new", sort: "newest", limit: 8 }),
    commerce.listProducts({ tag: "bestseller", limit: 10 }),
  ]);
  const categoryNames = Object.fromEntries(
    bestSellers.map((p) => [p.id, departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name]),
  );
  const navDepartments = departments.map((d) => ({ ...d, categories: d.categories.map((c) => ({ handle: c.handle, name: c.name, image: c.image })) }));
  const dept = (handle: string) => departments.find((d) => d.handle === handle);
  const jewellery = dept("jewellery");
  const hair = dept("hair");
  const watches = dept("wristwatches");

  // Hair textures lead to search, which matches products by their texture specification.
  const textures = [
    { label: "Body wave", q: "body wave", id: "1523264939339-c89f9dadde2e", pos: "50% 30%" },
    { label: "Deep wave", q: "deep wave", id: "1611601322175-ef8ec8c85f01", pos: "50% 30%" },
    { label: "Curly", q: "curly", id: "1519699047748-de8e457a634e", pos: "50% 30%" },
    { label: "Straight", q: "straight", id: "1544005313-94ddf0286df2", pos: "50% 30%" },
  ].map((t) => ({ label: t.label, href: `/search?q=${encodeURIComponent(t.q)}`, image: stock(t.id, `${t.label} hair`, 300, 300, t.pos) }));

  return (
    <>
      <Hero />
      <CategoryTabs departments={navDepartments} />
      {jewellery && <JewelleryCampaign department={jewellery} detail={stock("1617038220319-276d3cfab638", "Close-up of twisted gold hoops on a stone", 800, 1000)} />}
      <NewArrivals products={newArrivals} departments={departments} />
      {hair && <HairCampaign department={hair} textures={textures} />}
      <ProductRail id="best-sellers" eyebrow="Most loved" title="Best sellers" products={bestSellers} categoryNames={categoryNames} />
      {watches && <WatchCampaign department={watches} />}
      <BrandStory />
      <InstagramGallery />
    </>
  );
}
