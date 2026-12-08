import Link from "next/link";

/** Admin UI kit: page header, cards, stats, badges, empty states and pagination. Server-safe. */

export function PageHeader({ title, description, actions, back }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-[13px] text-neutral-500 hover:text-neutral-900">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-serif text-[30px] leading-tight text-[#16130f]">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-[14px] text-[#6b645a]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = "", pad = true }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`adm-card adm-in ${className}`}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-adm-line px-5 py-3.5">
          {title && <h2 className="text-[14.5px] font-semibold text-[#16130f]">{title}</h2>}
          {actions}
        </header>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, tone = "default", href }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "default" | "warn" | "bad" | "good"; href?: string }) {
  const accent = { default: "bg-gold", warn: "bg-amber-500", bad: "bg-red-600", good: "bg-emerald-600" }[tone];
  const body = (
    <div className="adm-card adm-in relative h-full overflow-hidden p-4 transition-colors hover:border-[#d9d2c4]">
      <span className={`absolute inset-y-0 left-0 w-[3px] ${accent}`} aria-hidden />
      <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#6b645a]">{label}</p>
      <p className="mt-2 text-[24px] font-semibold tabular-nums text-[#16130f]">{value}</p>
      {sub && <p className="mt-1 text-[12.5px] text-[#6b645a]">{sub}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

const BADGE: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-800 ring-red-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
  gray: "bg-neutral-100 text-neutral-700 ring-neutral-200",
  gold: "bg-[#fbf3d9] text-[#6b520d] ring-[#ecd78f]",
};
export function Badge({ tone = "gray", children }: { tone?: keyof typeof BADGE; children: React.ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${BADGE[tone]}`}>{children}</span>;
}

export const PAYMENT_TONE: Record<string, keyof typeof BADGE> = { pending: "amber", paid: "green", successful: "green", failed: "red", expired: "gray", cancelled: "gray", partially_refunded: "violet", refunded: "violet" };
export const FULFIL_TONE: Record<string, keyof typeof BADGE> = { new: "blue", processing: "amber", ready: "gold", shipped: "violet", delivered: "green", cancelled: "gray" };
export const PAYMENT_LABEL: Record<string, string> = { pending: "Awaiting payment", paid: "Paid", successful: "Successful", failed: "Failed", expired: "Expired", cancelled: "Cancelled", partially_refunded: "Partly refunded", refunded: "Refunded" };
export const FULFIL_LABEL: Record<string, string> = { new: "New order", processing: "Processing", ready: "Ready for dispatch", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 h-px w-10 bg-gold" aria-hidden />
      <p className="font-serif text-[22px] text-[#16130f]">{title}</p>
      {children && <div className="mt-2 max-w-[52ch] text-[14px] text-[#6b645a]">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "bad" | "good"; children: React.ReactNode }) {
  const cls = { info: "border-sky-200 bg-sky-50 text-sky-900", warn: "border-amber-200 bg-amber-50 text-amber-900", bad: "border-red-200 bg-red-50 text-red-900", good: "border-emerald-200 bg-emerald-50 text-emerald-900" }[tone];
  return <div className={`rounded-lg border px-4 py-3 text-[13.5px] leading-relaxed ${cls}`}>{children}</div>;
}

/** Page links that keep the other query parameters. */
export function Pagination({ page, pages, params, basePath }: { page: number; pages: number; params: Record<string, string | undefined>; basePath: string }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `${basePath}?${q}`;
  };
  return (
    <nav className="flex items-center justify-between border-t border-adm-line px-5 py-3 text-[13px] text-[#6b645a]" aria-label="Pagination">
      <span>
        Page {page} of {pages}
      </span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className="adm-btn adm-btn-secondary adm-btn-sm">
            Previous
          </Link>
        ) : null}
        {page < pages ? (
          <Link href={href(page + 1)} className="adm-btn adm-btn-secondary adm-btn-sm">
            Next
          </Link>
        ) : null}
      </span>
    </nav>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: React.ReactNode; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="adm-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="adm-hint">{hint}</p>}
    </div>
  );
}

export const fmtDate = (d: Date | string | null | undefined, withTime = false) =>
  d ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "Europe/London" }).format(new Date(d)) : "—";
