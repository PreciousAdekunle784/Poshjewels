import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

/** Customer accounts arrive with the commerce backend; until then this page says so plainly. */
export default function AccountPage() {
  return (
    <div className="container-lux grid gap-12 pb-20 pt-8 lg:grid-cols-12 lg:pt-14">
      <div className="lg:col-span-6">
        <h1 className="display t-title">Your account</h1>
        <p className="mt-5 max-w-[46ch] leading-relaxed text-stone">
          Customer accounts open with the online store. You&rsquo;ll be able to sign in, track orders and manage your details here.
        </p>
        <p className="mt-3 max-w-[46ch] leading-relaxed text-stone">In the meantime, your bag and wishlist are saved on this device.</p>
      </div>
      <ul className="grid content-start gap-3 lg:col-span-5 lg:col-start-8">
        {[
          ["/wishlist", "Your wishlist"],
          ["/bag", "Your bag"],
          ["/new-arrivals", "New arrivals"],
        ].map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="group flex items-center justify-between border border-line px-5 py-4 transition-colors hover:border-obsidian">
              <span className="text-[15px] font-medium">{label}</span>
              <ArrowIcon size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
