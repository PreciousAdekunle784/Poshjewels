import Link from "next/link";
import { site as staticSite } from "@/content/site";
import { getSite } from "@/lib/server/content";
import { getSetting } from "@/lib/server/settings";
import { Logo } from "@/components/ui/logo";
import { InstagramIcon } from "@/components/ui/icons";
import { NewsletterForm } from "./newsletter-form";
import type { NavDepartment } from "./nav-types";

const care: [string, string][] = [
  ["/contact", "Contact us"],
  ["/delivery", "Delivery"],
  ["/returns", "Returns & refunds"],
  ["/account", "Your account"],
  ["/wishlist", "Wishlist"],
];
const legal: [string, string][] = [
  ["/privacy", "Privacy policy"],
  ["/terms", "Terms & conditions"],
];

function Column({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="eyebrow text-gold">{title}</p>
      <ul className="mt-4 grid gap-2.5 text-[14px]">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="text-ink/70 transition-colors hover:text-ink">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Footer({ departments, notice }: { departments: NavDepartment[]; notice: string | null }) {
  const site = await getSite();
  const store = await getSetting("store");
  const { contact, social, payments } = site.footer;
  const socials = [
    { href: social.instagram, label: "Instagram" },
    { href: social.tiktok, label: "TikTok" },
    { href: social.facebook, label: "Facebook" },
  ].filter((s) => s.href);
  const shop: [string, string][] = [
    ["/new-arrivals", "New in"],
    ...departments.map((d): [string, string] => [`/shop/${d.handle}`, d.handle === "wristwatches" ? "Watches" : d.name]),
    ["/sale", "Sale"],
    ["/shop", "Shop the collection"],
    ["/about", "Our story"],
  ];

  return (
    <footer className="border-t border-hairline bg-deep text-ink">
      {/* Newsletter */}
      <div className="border-b border-ink/10">
        <div className="container-lux grid items-end gap-8 py-14 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <h2 className="caps t-section">{site.newsletter.headline}</h2>
            <p className="mt-3 max-w-[42ch] text-ink/65">{site.newsletter.copy}</p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <NewsletterForm tone="dark" />
          </div>
        </div>
      </div>

      <div className="container-lux grid grid-cols-2 gap-x-6 gap-y-10 py-14 sm:grid-cols-3 lg:grid-cols-12 lg:py-16">
        <div className="col-span-2 sm:col-span-3 lg:col-span-4">
          <Logo src={store.logoUrl} layout="stack" className="text-[18px]" markClassName="h-16 w-auto" />
          <p className="mt-3 font-serif text-[19px] italic text-champagne">{site.tagline}</p>
          <p className="mt-5 max-w-[34ch] text-[14px] leading-relaxed text-ink/65">{site.footer.blurb}</p>
          {(contact.email || contact.phone) && (
            <ul className="mt-5 grid gap-1.5 text-[14px]">
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className="text-ink/80 underline-offset-4 hover:underline">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.phone && (
                <li>
                  <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="text-ink/80 underline-offset-4 hover:underline">
                    {contact.phone}
                  </a>
                </li>
              )}
            </ul>
          )}
          {socials.length > 0 && (
            <ul className="mt-6 flex gap-5 text-[13.5px]">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ink/75 hover:text-ink">
                    {s.label === "Instagram" && <InstagramIcon size={15} />}
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="lg:col-span-2 lg:col-start-6">
          <Column title="Shop" links={shop} />
        </div>
        <div className="lg:col-span-2">
          <Column title="Customer care" links={care} />
        </div>
        <div className="lg:col-span-2">
          <Column title="Legal" links={legal} />
        </div>
      </div>

      <div className="container-lux flex flex-col gap-3 border-t border-ink/10 py-6 text-[12px] text-ink/45 lg:flex-row lg:items-center lg:justify-between">
        <p>© {new Date().getFullYear()} POSH JEWELS</p>
        {/* Honest preview notice while the development catalogue is in use. */}
        {notice && <p>{notice}</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {payments.length > 0 && (
            <ul className="flex gap-2" aria-label="Accepted payment methods">
              {payments.map((m) => (
                <li key={m} className="border border-ink/20 px-2 py-0.5 text-[11px] text-ink/70">
                  {m}
                </li>
              ))}
            </ul>
          )}
          <p>
            {site.region.country} · Prices in {site.region.currency} ({site.region.symbol})
          </p>
        </div>
      </div>
    </footer>
  );
}
