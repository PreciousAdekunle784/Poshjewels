"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AdminIcons } from "./icons";
import { logout } from "@/lib/server/actions/auth";

export type NavItem = { href: string; label: string; icon: string; badge?: number };
export type Alert = { href: string; label: string; count: number; tone: "red" | "amber" | "blue" };

/** Admin chrome: a dark sidebar (drawer on phones) and a top bar with search, alerts, quick actions and profile. */
export function AdminShell({ nav, alerts, admin, quick, children }: { nav: NavItem[]; alerts: Alert[]; admin: { name: string; email: string; roleLabel: string }; quick: { href: string; label: string }[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const total = alerts.reduce((n, a) => n + a.count, 0);

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col bg-[#0b0a08] text-[#d8cfbf]">
      <Link href="/admin" className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <Image src="/brand/logo-mark.png" alt="" width={169} height={186} className="h-9 w-auto" />
        <span>
          <span className="wordmark block text-[14px] text-gold">POSH JEWELS</span>
          <span className="mt-1 block text-[11px] uppercase tracking-[0.16em] text-[#8f8676]">Admin</span>
        </span>
      </Link>
      <ul className="flex-1 overflow-y-auto px-3 py-4">
        {nav.map((item) => {
          const on = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-colors ${on ? "bg-white/[0.08] text-white" : "hover:bg-white/[0.04] hover:text-white"}`}
              >
                <span className={on ? "text-gold" : "text-[#8f8676] group-hover:text-[#d8cfbf]"}>{AdminIcons[item.icon]}</span>
                <span className="flex-1">{item.label}</span>
                {item.badge ? <span className="rounded-full bg-gold px-1.5 text-[11px] font-semibold text-[#0b0a08] tabular-nums">{item.badge}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] hover:bg-white/[0.04] hover:text-white">
          <span className="text-[#8f8676]">{AdminIcons.store}</span> View store
        </Link>
        <form action={logout}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] hover:bg-white/[0.04] hover:text-white">
            <span className="text-[#8f8676]">{AdminIcons.logout}</span> Log out
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen lg:block">{sidebar}</aside>
      {/* Phone/tablet drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-black/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <div className={`absolute inset-y-0 left-0 w-[272px] transition-transform duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`} inert={!open}>
          {sidebar}
        </div>
      </div>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-adm-line bg-white/95 px-4 backdrop-blur lg:px-8">
          <button type="button" onClick={() => setOpen(true)} className="-ml-1 flex h-10 w-10 items-center justify-center rounded-lg hover:bg-neutral-100 lg:hidden" aria-label="Open navigation">
            {AdminIcons.menu}
          </button>
          <form action="/admin/search" className="relative flex-1 sm:max-w-md" role="search">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-neutral-400">{AdminIcons.search}</span>
            <label htmlFor="admin-q" className="sr-only">
              Search orders, products and customers
            </label>
            <input id="admin-q" name="q" placeholder="Search orders, products, customers…" className="adm-input min-h-10 pl-10" />
          </form>
          <div className="ml-auto flex items-center gap-1.5">
            <Menu label="Quick actions" button={<span className="flex items-center gap-1.5">{AdminIcons.plus}<span className="hidden text-[13px] font-medium sm:inline">New</span></span>} buttonClass="adm-btn adm-btn-gold adm-btn-sm">
              {quick.map((q) => (
                <Link key={q.href} href={q.href} className="block rounded-md px-3 py-2 text-[13.5px] hover:bg-neutral-100">
                  {q.label}
                </Link>
              ))}
            </Menu>
            <Menu
              label={`Notifications${total ? `, ${total}` : ""}`}
              button={
                <span className="relative">
                  {AdminIcons.bell}
                  {total > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-4 text-white tabular-nums">{total > 99 ? "99+" : total}</span>}
                </span>
              }
              buttonClass="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-neutral-100"
            >
              <p className="px-3 pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-neutral-500">Needs attention</p>
              {alerts.filter((a) => a.count > 0).length === 0 && <p className="px-3 py-3 text-[13.5px] text-neutral-500">All clear: nothing needs attention.</p>}
              {alerts
                .filter((a) => a.count > 0)
                .map((a) => (
                  <Link key={a.href} href={a.href} className="flex items-center justify-between gap-4 rounded-md px-3 py-2 text-[13.5px] hover:bg-neutral-100">
                    {a.label}
                    <span className={`rounded-full px-2 text-[12px] font-semibold tabular-nums ${a.tone === "red" ? "bg-red-50 text-red-700" : a.tone === "amber" ? "bg-amber-50 text-amber-800" : "bg-sky-50 text-sky-800"}`}>{a.count}</span>
                  </Link>
                ))}
            </Menu>
            <Menu
              label="Account"
              button={<span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#16130f] text-[13px] font-semibold text-gold">{admin.name.slice(0, 1).toUpperCase()}</span>}
              buttonClass="rounded-full"
            >
              <div className="border-b border-adm-line px-3 pb-2.5 pt-2">
                <p className="text-[13.5px] font-medium">{admin.name}</p>
                <p className="text-[12px] text-neutral-500">{admin.email}</p>
                <p className="mt-1 text-[11.5px] font-medium text-gold-deep">{admin.roleLabel}</p>
              </div>
              <Link href="/admin/settings/security" className="mt-1 block rounded-md px-3 py-2 text-[13.5px] hover:bg-neutral-100">
                Password &amp; sessions
              </Link>
              <form action={logout}>
                <button type="submit" className="block w-full rounded-md px-3 py-2 text-left text-[13.5px] hover:bg-neutral-100">
                  Log out
                </button>
              </form>
            </Menu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

function Menu({ label, button, buttonClass, children }: { label: string; button: React.ReactNode; buttonClass: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" className={buttonClass} aria-label={label} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        {button}
      </button>
      {open && <div className="adm-in absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-adm-line bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(22,19,15,0.25)]">{children}</div>}
    </div>
  );
}
