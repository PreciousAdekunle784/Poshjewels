import { commerce } from "@/lib/commerce";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BottomNav } from "@/components/layout/bottom-nav";
import { BagDrawer } from "@/components/layout/bag-drawer";
import { ToastHost } from "@/components/layout/toast";
import { StoreStateProvider } from "@/components/state/store-state";
import type { NavDepartment } from "@/components/layout/nav-types";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const departments: NavDepartment[] = (await commerce.listDepartments()).map((d) => ({
    handle: d.handle,
    name: d.name,
    tagline: d.tagline,
    description: d.description,
    image: d.image,
    categories: d.categories.map((c) => ({ handle: c.handle, name: c.name, image: c.image })),
  }));
  return (
    <StoreStateProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-obsidian focus:px-4 focus:py-2 focus:text-ivory">
        Skip to content
      </a>
      <AnnouncementBar />
      <Header departments={departments} />
      <main id="main">{children}</main>
      <Footer departments={departments} />
      <BottomNav />
      <BagDrawer />
      <ToastHost />
    </StoreStateProvider>
  );
}
