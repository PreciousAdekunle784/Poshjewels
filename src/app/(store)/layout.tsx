import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { commerce } from "@/lib/commerce";
import { getSite } from "@/lib/server/content";
import { paymentMode } from "@/lib/server/payments";
import { getSetting } from "@/lib/server/settings";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BottomNav } from "@/components/layout/bottom-nav";
import { BagDrawer } from "@/components/layout/bag-drawer";
import { ToastHost } from "@/components/layout/toast";
import { StoreStateProvider } from "@/components/state/store-state";
import type { NavDepartment } from "@/components/layout/nav-types";

/** Rendered per request: catalogue, prices, stock and content come live from the database. */
export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const departments: NavDepartment[] = (await commerce.listDepartments()).map((d) => ({
    handle: d.handle,
    name: d.name,
    tagline: d.tagline,
    description: d.description,
    image: d.image,
    categories: d.categories.map((c) => ({ handle: c.handle, name: c.name, image: c.image })),
  }));
  const [site, store, [{ samples }]] = await Promise.all([getSite(), getSetting("store"), db.select({ samples: count() }).from(schema.products).where(and(eq(schema.products.isSample, true), eq(schema.products.status, "published")))]);
  const mode = paymentMode();
  // An honest preview notice while sample products are shown or real payments aren't connected.
  const notice = [samples > 0 && "some products and photography are temporary samples", mode === "none" && "online payments aren't connected yet", mode === "sandbox" && "payments are in test mode (no real money is taken)"].filter(Boolean).join(", and ");
  return (
    <StoreStateProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-gold focus:px-4 focus:py-2 focus:text-ground">
        Skip to content
      </a>
      <AnnouncementBar messages={site.announcement} />
      <Header departments={departments} logoSrc={store.logoUrl} />
      <main id="main">{children}</main>
      <Footer departments={departments} notice={notice ? `Preview store: ${notice}.` : null} />
      <BottomNav />
      <BagDrawer />
      <ToastHost />
    </StoreStateProvider>
  );
}
