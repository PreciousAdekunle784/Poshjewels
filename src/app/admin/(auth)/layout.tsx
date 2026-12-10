import Image from "next/image";
import { markImage } from "@/lib/media-loader";

/** Sign-in pages: the brand on a dark panel, the form on white. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0b0a08] p-12 text-[#f3ead8] lg:flex">
        <div className="flex items-center gap-3">
          <Image {...markImage("/brand/logo-mark.png")} alt="" width={169} height={186} className="h-10 w-auto" loading="eager" />
          <span className="wordmark text-[18px] text-gold">POSH JEWELS</span>
        </div>
        <div>
          <p className="font-serif text-[44px] uppercase leading-[1.02]">
            Quality &amp; <em className="text-gold">Durability</em>
          </p>
          <p className="mt-4 max-w-[36ch] text-[15px] leading-relaxed text-[#a89e8e]">The store management dashboard: products, orders, payments, customers and content in one place.</p>
        </div>
        <p className="text-[12px] text-[#a89e8e]">Authorised administrators only. Activity is recorded.</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-5 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0b0a08]">
              <Image {...markImage("/brand/logo-mark.png")} alt="" width={169} height={186} className="h-7 w-auto" />
            </span>
            <span className="wordmark text-[15px] text-gold-deep">POSH JEWELS</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
