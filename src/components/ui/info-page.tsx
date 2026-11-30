import Link from "next/link";

/**
 * Layout for customer-care and legal pages. These pages state what is true today and mark what the
 * brand has yet to confirm; they never invent policies, prices or delivery promises.
 */
export function InfoPage({ eyebrow, title, intro, children, contactLink = true }: { eyebrow: string; title: string; intro: string; children: React.ReactNode; contactLink?: boolean }) {
  return (
    <div className="container-lux grid gap-10 pb-20 pt-8 lg:grid-cols-12 lg:pt-14">
      <header className="lg:col-span-5">
        <p className="eyebrow text-gold">{eyebrow}</p>
        <h1 className="caps t-campaign mt-2.5">{title}</h1>
        <p className="mt-5 max-w-[42ch] leading-relaxed text-muted">{intro}</p>
      </header>
      <div className="max-w-[62ch] space-y-8 text-[15px] leading-relaxed lg:col-span-6 lg:col-start-7 [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:leading-tight [&_p]:mt-2 [&_p]:text-muted">
        {children}
        {contactLink && (
          <p className="border-t border-hairline pt-6 text-[13px]">
            Questions in the meantime? See{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}

/** A marked note for details the brand still has to confirm. */
export function ToConfirm({ children }: { children: React.ReactNode }) {
  return <p className="border-l-2 border-gold pl-3 text-[13.5px]">{children}</p>;
}
