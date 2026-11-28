import Link from "next/link";
import { site } from "@/content/site";
import type { NavDepartment } from "./nav-types";

export function Footer({ departments }: { departments: NavDepartment[] }) {
  const { contact } = site.footer;
  return (
    <footer className="bg-obsidian text-ivory">
      <div className="container-lux grid gap-12 pb-12 pt-16 lg:grid-cols-12 lg:pt-20">
        <div className="lg:col-span-4">
          <p className="wordmark text-[24px]">Posh Jewel</p>
          <span className="mt-5 block h-px w-12 bg-gold" aria-hidden />
          <p className="mt-5 max-w-[34ch] text-[14px] leading-relaxed text-ivory/70">{site.footer.blurb}</p>
        </div>
        {departments.map((d) => (
          <div key={d.handle} className="lg:col-span-2">
            <p className="eyebrow text-gold">{d.name}</p>
            <ul className="mt-4 grid gap-2.5 text-[14px]">
              {d.categories.map((c) => (
                <li key={c.handle}>
                  <Link href={`/shop/${d.handle}/${c.handle}`} className="text-ivory/75 transition-colors hover:text-ivory">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="lg:col-span-2">
          <p className="eyebrow text-gold">Posh Jewel</p>
          <ul className="mt-4 grid gap-2.5 text-[14px]">
            {[
              ["/new-arrivals", "New Arrivals"],
              ["/about", "About"],
              ["/account", "Account"],
              ["/wishlist", "Wishlist"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-ivory/75 transition-colors hover:text-ivory">
                  {label}
                </Link>
              </li>
            ))}
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className="text-ivory/75 hover:text-ivory">
                  {contact.email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="container-lux flex flex-col gap-2 border-t border-ivory/10 py-6 text-[12px] text-ivory/50 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} POSH JEWEL. All rights reserved.</p>
        <p>United Kingdom · Prices in GBP (£)</p>
      </div>
    </footer>
  );
}
