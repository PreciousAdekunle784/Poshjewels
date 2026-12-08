import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPence } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, Pagination, Stat, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Customers" };
const PER = 30;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin("customers");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const paidOrders = sql<number>`count(${schema.orders.id}) filter (where ${schema.orders.paymentStatus} in ('paid','partially_refunded','refunded'))::int`;
  const spent = sql<number>`coalesce(sum(${schema.orders.total}) filter (where ${schema.orders.paymentStatus} in ('paid','partially_refunded')),0)::int`;
  const last = sql<string | null>`max(${schema.orders.paidAt})`;
  const conds: SQL[] = [];
  if (sp.q) conds.push(or(ilike(schema.customers.name, `%${sp.q}%`), ilike(schema.customers.email, `%${sp.q}%`), ilike(schema.customers.phone, `%${sp.q}%`))!);
  const having = sp.segment === "repeat" ? sql`${paidOrders} >= 2` : sp.segment === "one" ? sql`${paidOrders} = 1` : sp.segment === "none" ? sql`${paidOrders} = 0` : undefined;
  const order = sp.sort === "spent" ? desc(spent) : sp.sort === "orders" ? desc(paidOrders) : sp.sort === "name" ? asc(schema.customers.name) : desc(schema.customers.createdAt);
  const base = db.select({ c: schema.customers, orders: paidOrders, spent, last }).from(schema.customers).leftJoin(schema.orders, eq(schema.orders.customerId, schema.customers.id)).where(conds.length ? conds[0] : undefined).groupBy(schema.customers.id);
  const [rows, all] = await Promise.all([
    (having ? base.having(having) : base).orderBy(order).limit(PER).offset((page - 1) * PER),
    db.select({ orders: paidOrders }).from(schema.customers).leftJoin(schema.orders, eq(schema.orders.customerId, schema.customers.id)).groupBy(schema.customers.id),
  ]);
  const total = all.filter((r) => (sp.segment === "repeat" ? r.orders >= 2 : sp.segment === "one" ? r.orders === 1 : sp.segment === "none" ? r.orders === 0 : true)).length;
  const repeat = all.filter((r) => r.orders >= 2).length;
  const buyers = all.filter((r) => r.orders >= 1).length;
  return (
    <div className="space-y-5">
      <PageHeader title="Customers" description="Everyone who has checked out on the website, with their order history." actions={<a href="/api/admin/exports/customers" className="adm-btn adm-btn-secondary">Export CSV</a>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Customers" value={all.length} sub="Placed at least one order" />
        <Stat label="Paying customers" value={buyers} href="/admin/customers?segment=one" />
        <Stat label="Repeat customers" value={repeat} sub={buyers ? `${Math.round((repeat / buyers) * 100)}% of paying customers` : undefined} tone="good" href="/admin/customers?segment=repeat" />
        <Stat label="Checkout only" value={all.length - buyers} sub="Started but never paid" href="/admin/customers?segment=none" />
      </div>
      <Card pad={false}>
        <form action="/admin/customers" className="flex flex-wrap gap-2 border-b border-adm-line p-4">
          <input name="q" defaultValue={sp.q} placeholder="Name, email or phone" className="adm-input min-w-[220px] flex-1" aria-label="Search customers" />
          <select name="segment" defaultValue={sp.segment ?? ""} className="adm-input w-auto" aria-label="Segment">
            <option value="">All customers</option>
            <option value="repeat">Repeat (2+ orders)</option>
            <option value="one">One order</option>
            <option value="none">No paid orders</option>
          </select>
          <select name="sort" defaultValue={sp.sort ?? ""} className="adm-input w-auto" aria-label="Sort">
            <option value="">Newest</option>
            <option value="spent">Highest spend</option>
            <option value="orders">Most orders</option>
            <option value="name">Name A–Z</option>
          </select>
          <button className="adm-btn adm-btn-secondary">Apply</button>
        </form>
        {rows.length === 0 ? <EmptyState title={all.length ? "No customers match" : "No customers yet"}>{all.length ? "Try a different search." : "Customer records are created automatically when someone checks out."}</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[880px]">
              <thead><tr><th>Customer</th><th>Phone</th><th>First seen</th><th className="text-right">Paid orders</th><th className="text-right">Total spent</th><th>Last purchase</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.c.id}>
                    <td><Link href={`/admin/customers/${r.c.id}`} className="font-medium hover:underline">{r.c.name}</Link><span className="block text-[12px] text-neutral-500">{r.c.email}</span></td>
                    <td className="text-neutral-600">{r.c.phone ?? "—"}</td>
                    <td className="text-neutral-600">{fmtDate(r.c.createdAt)}</td>
                    <td className="text-right tabular-nums">{r.orders}</td>
                    <td className="text-right tabular-nums">{formatPence(r.spent)}</td>
                    <td className="text-neutral-600">{r.last ? fmtDate(r.last) : "—"}</td>
                    <td>{r.c.status === "blocked" ? <Badge tone="red">Blocked</Badge> : r.orders >= 2 ? <Badge tone="gold">Repeat</Badge> : r.orders === 1 ? <Badge tone="green">Customer</Badge> : <Badge>No purchase</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} params={{ q: sp.q, segment: sp.segment, sort: sp.sort }} basePath="/admin/customers" />
      </Card>
    </div>
  );
}
