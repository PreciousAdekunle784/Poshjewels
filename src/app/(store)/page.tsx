import { commerce } from "@/lib/commerce";
import { BrandStory, DepartmentCampaigns, FeaturedProducts, Hero, InstagramGallery, NewArrivals, NewsletterBand, PromoCampaign } from "@/components/home/sections";
import { CategoryTabs } from "@/components/home/category-tabs";
import { ProductRail } from "@/components/home/product-rail";

/**
 * Homepage. 1 announcement and 2 header come from the store layout; 13 footer too.
 * 3 hero · 4 department campaigns · 5 shop by category · 6 new arrivals · 7 featured ·
 * 8 brand story · 9 best sellers · 10 promotional campaign · 11 Instagram · 12 newsletter.
 */
export default async function HomePage() {
  const [departments, newArrivals, featured, bestSellers] = await Promise.all([
    commerce.listDepartments(),
    commerce.listProducts({ tag: "new", sort: "newest", limit: 8 }),
    commerce.listProducts({ tag: "featured", limit: 5 }),
    commerce.listProducts({ tag: "bestseller", limit: 10 }),
  ]);
  const categoryNames = Object.fromEntries(
    bestSellers.map((p) => [p.id, departments.find((d) => d.handle === p.department)?.categories.find((c) => c.handle === p.category)?.name]),
  );
  const navDepartments = departments.map((d) => ({ ...d, categories: d.categories.map((c) => ({ handle: c.handle, name: c.name, image: c.image })) }));

  return (
    <>
      <Hero />
      <DepartmentCampaigns departments={departments} />
      <CategoryTabs departments={navDepartments} />
      <NewArrivals products={newArrivals} departments={departments} />
      <FeaturedProducts products={featured} departments={departments} />
      <BrandStory />
      <ProductRail id="best-sellers" eyebrow="Most loved" title="Best sellers" products={bestSellers} categoryNames={categoryNames} />
      <PromoCampaign />
      <InstagramGallery />
      <NewsletterBand />
    </>
  );
}
