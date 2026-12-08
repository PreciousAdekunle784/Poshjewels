import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { PERMISSIONS, ROLES, type Role } from "@/lib/auth/permissions";
import { Badge, Card, PageHeader, Pagination, fmtDate } from "@/components/admin/ui";
import { CreateAdminForm, EditAdminForm } from "./admin-forms";

export const metadata: Metadata = { title: "Administrators" };
const PERM_LABEL: Record<string, string> = { overview: "Overview", products: "Products", inventory: "Inventory", orders: "Orders", payments: "Payments (view)", "payments.refund": "Issue refunds", "payments.reconcile": "Record manual payments", customers: "Customers", coupons: "Coupons", shipping: "Shipping", content: "Website content", reviews: "Reviews", reports: "Reports", admins: "Administrators", settings: "Settings" };

export default async function AdministratorsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const me = await requireAdmin("admins");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [admins, logs] = await Promise.all([
    db.select().from(schema.admins).orderBy(asc(schema.admins.createdAt)),
    db.select({ l: schema.auditLogs, name: schema.admins.name }).from(schema.auditLogs).leftJoin(schema.admins, eq(schema.admins.id, schema.auditLogs.adminId)).orderBy(desc(schema.auditLogs.createdAt)).limit(30).offset((page - 1) * 30),
  ]);
  const roles = (Object.keys(ROLES) as Role[]).map((k) => ({ key: k, label: ROLES[k].label }));
  return (
    <div className="space-y-5">
      <PageHeader title="Administrators" description="Who can manage the store, and what each role can do. Only Super Admins can see this page." />
      <Card title="Team" pad={false}>
        <ul className="divide-y divide-adm-line">
          {admins.map((a) => (
            <li key={a.id}>
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <span><span className="font-medium">{a.name}</span>{a.id === me.id && <span className="text-neutral-500"> (you)</span>}<span className="block text-[12.5px] text-neutral-500">{a.email}</span></span>
                  <span className="flex items-center gap-2 text-[12.5px] text-neutral-500"><Badge tone={a.role === "super_admin" ? "gold" : "blue"}>{ROLES[a.role].label}</Badge>{!a.active && <Badge tone="red">Disabled</Badge>}Last sign-in {a.lastLoginAt ? fmtDate(a.lastLoginAt, true) : "never"}</span>
                </summary>
                <div className="border-t border-adm-line bg-[#fbfaf7] p-5"><EditAdminForm id={a.id} role={a.role} active={a.active} roles={roles} isSelf={a.id === me.id} /></div>
              </details>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Add an administrator"><CreateAdminForm roles={roles} /></Card>
      <Card title="Role permissions" pad={false}>
        <div className="overflow-x-auto">
          <table className="adm-table min-w-[720px]">
            <thead><tr><th>Permission</th>{roles.map((r) => <th key={r.key} className="text-center">{r.label}</th>)}</tr></thead>
            <tbody>{PERMISSIONS.map((p) => <tr key={p}><td>{PERM_LABEL[p]}</td>{roles.map((r) => <td key={r.key} className="text-center">{ROLES[r.key as Role].permissions.includes(p) ? <span className="text-emerald-700" aria-label="Yes">✓</span> : <span className="text-neutral-300" aria-label="No">—</span>}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Card>
      <Card title="Audit log" pad={false} actions={<span className="text-[12px] text-neutral-500">Important administrator actions</span>}>
        <div className="overflow-x-auto">
          <table className="adm-table min-w-[720px]">
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>IP</th></tr></thead>
            <tbody>{logs.map(({ l, name }) => <tr key={l.id}><td className="whitespace-nowrap text-neutral-600">{fmtDate(l.createdAt, true)}</td><td>{name ?? "System"}</td><td>{l.summary}</td><td className="font-mono text-[12px] text-neutral-500">{l.ip ?? "—"}</td></tr>)}</tbody>
          </table>
        </div>
        <Pagination page={page} pages={page + (logs.length === 30 ? 1 : 0)} params={{}} basePath="/admin/administrators" />
      </Card>
    </div>
  );
}
