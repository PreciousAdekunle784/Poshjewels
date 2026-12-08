import type { Metadata } from "next";
import Link from "next/link";
import { desc, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { formatPence } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, PAYMENT_LABEL, PAYMENT_TONE, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const admin = await requireAdmin();
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const like = `%${q}%`;
  const [orders, products, customers] = q
    ? await Promise.all([
        can(admin.role, "orders") ? db.select().from(schema.orders).where(or(ilike(schema.orders.number, like), ilike(schema.orders.email, like), ilike(schema.orders.name, like), ilike(schema.orders.phone, like))).orderBy(desc(schema.orders.createdAt)).limit(10) : Promise.resolve([]),
        can(admin.role, "products") ? db.select().from(schema.products).where(or(ilike(schema.products.title, like), ilike(schema.products.handle, like), sql`exists (select 1 from product_variants v where v.product_id = ${sql.raw('"products"."id"')} and v.sku ilike ${like})`)).limit(10) : Promise.resolve([]),
        can(admin.role, "customers") ? db.select().from(schema.customers).where(or(ilike(schema.customers.name, like), ilike(schema.customers.email, like), ilike(schema.customers.phone, like))).limit(10) : Promise.resolve([]),
      ])
    : [[], [], []];
  const none = q && !orders.length && !products.length && !customers.length;
  return (
    <div className="space-y-5">
      <PageHeader title={q ? `Results for “${q}”` : "Search"} description="Orders by number, name, email or phone; products by name or SKU; customers by name, email or phone." />
      {!q && <Card><EmptyState title="Search the store">Use the search box at the top of any admin page.</EmptyState></Card>}
      {none && <Card><EmptyState title="Nothing found">Try an order number (e.g. PJ261208), an email address, or part of a product name.</EmptyState></Card>}
      {orders.length > 0 && <Card title="Orders" pad={false}><ul className="divide-y divide-adm-line">{orders.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13.5px] hover:bg-neutral-50"><span><span className="font-medium">{o.number}</span> · {o.name} <span className="text-neutral-500">{o.email}</span></span><span className="flex items-center gap-2"><span className="tabular-nums">{formatPence(o.total, o.currency)}</span><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge><span className="text-neutral-500">{fmtDate(o.createdAt)}</span></span></Link></li>)}</ul></Card>}
      {products.length > 0 && <Card title="Products" pad={false}><ul className="divide-y divide-adm-line">{products.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-2 px-5 py-3 text-[13.5px] hover:bg-neutral-50"><span className="font-medium">{p.title}</span><Badge tone={p.status === "published" ? "green" : "gray"}>{p.status}</Badge></Link></li>)}</ul></Card>}
      {customers.length > 0 && <Card title="Customers" pad={false}><ul className="divide-y divide-adm-line">{customers.map((c) => <li key={c.id}><Link href={`/admin/customers/${c.id}`} className="flex items-center justify-between gap-2 px-5 py-3 text-[13.5px] hover:bg-neutral-50"><span className="font-medium">{c.name}</span><span className="text-neutral-500">{c.email}</span></Link></li>)}</ul></Card>}
    </div>
  );
}
