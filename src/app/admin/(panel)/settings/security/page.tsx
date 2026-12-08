import type { Metadata } from "next";
import { and, desc, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, Card, PageHeader, fmtDate } from "@/components/admin/ui";
import { ChangePasswordForm, RevokeButton } from "../forms";

export const metadata: Metadata = { title: "Security" };

/** Every administrator can manage their own password and sessions here. */
export default async function SecurityPage() {
  const me = await requireAdmin();
  const [sessions, attempts] = await Promise.all([
    db.select().from(schema.adminSessions).where(and(eq(schema.adminSessions.adminId, me.id), gt(schema.adminSessions.expiresAt, new Date()))).orderBy(desc(schema.adminSessions.lastSeenAt)),
    db.select().from(schema.loginAttempts).where(eq(schema.loginAttempts.email, me.email)).orderBy(desc(schema.loginAttempts.createdAt)).limit(20),
  ]);
  return (
    <>
      <PageHeader title="Password & sessions" description="Your sign-in security. Sessions expire after 12 hours, or 30 days with “keep me signed in”." />
      <Card title="Change password"><ChangePasswordForm /></Card>
      <Card title="Signed-in devices" pad={false}>
        <ul className="divide-y divide-adm-line">
          {sessions.map((s) => (
            <li key={s.tokenHash} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13.5px]">
              <span><span className="block">{s.userAgent?.slice(0, 90) ?? "Unknown device"}</span><span className="text-[12.5px] text-neutral-500">IP {s.ip ?? "—"} · last active {fmtDate(s.lastSeenAt, true)} · expires {fmtDate(s.expiresAt, true)}</span></span>
              {s.tokenHash === me.sessionHash ? <Badge tone="green">This device</Badge> : <RevokeButton token={s.tokenHash} />}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Recent sign-in activity" pad={false}>
        <table className="adm-table"><thead><tr><th>When</th><th>Result</th><th>IP</th></tr></thead>
          <tbody>{attempts.map((a) => <tr key={a.id}><td className="text-neutral-600">{fmtDate(a.createdAt, true)}</td><td><Badge tone={a.success ? "green" : "red"}>{a.success ? "Signed in" : "Failed attempt"}</Badge></td><td className="font-mono text-[12px]">{a.ip ?? "—"}</td></tr>)}</tbody>
        </table>
      </Card>
    </>
  );
}
