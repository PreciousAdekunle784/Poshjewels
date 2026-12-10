import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { Card, EmptyState, PageHeader, Pagination, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Activity log" };
const PER_PAGE = 40;

/** Everything changed in the admin, newest first: products, orders, refunds, settings, sign-ins. */
export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin("settings");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const logs = await db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt)).limit(PER_PAGE).offset((page - 1) * PER_PAGE);
  return (
    <div className="space-y-5">
      <PageHeader title="Activity log" description="A record of every change made in the admin and every sign-in, newest first." />
      <Card pad={false}>
        {logs.length === 0 ? (
          <EmptyState title="Nothing recorded yet">Changes made in the admin will appear here.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[560px]">
              <thead><tr><th>When</th><th>What happened</th><th>Network address</th></tr></thead>
              <tbody>{logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap text-neutral-600">{fmtDate(l.createdAt, true)}</td><td>{l.summary}</td><td className="font-mono text-[12px] text-neutral-500">{l.ip ?? "—"}</td></tr>)}</tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={page + (logs.length === PER_PAGE ? 1 : 0)} params={{}} basePath="/admin/settings/activity" />
      </Card>
    </div>
  );
}
