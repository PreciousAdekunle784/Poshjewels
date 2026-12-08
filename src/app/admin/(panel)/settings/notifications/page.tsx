import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { getSetting } from "@/lib/server/settings";
import { DEFAULT_TEMPLATES, emailConfigured, getTemplate, type TemplateKey } from "@/lib/server/email";
import { Badge, Card, Notice, PageHeader, fmtDate } from "@/components/admin/ui";
import { NotificationForm, TemplateForm } from "../forms";

export const metadata: Metadata = { title: "Notifications" };
const VARS = "{{name}}, {{order_number}}, {{total}}, {{delivery_method}}, {{tracking}}, {{refund_amount}}";

export default async function NotificationsPage() {
  await requireAdmin("settings");
  const keys = Object.keys(DEFAULT_TEMPLATES) as TemplateKey[];
  const [n, templates, log] = await Promise.all([getSetting("notifications"), Promise.all(keys.map(getTemplate)), db.select().from(schema.emailLog).orderBy(desc(schema.emailLog.createdAt)).limit(40)]);
  return (
    <>
      <PageHeader title="Notifications" description="Emails sent to customers and to the team, and where admin alerts go." />
      {!emailConfigured() && <Notice tone="warn">Email isn&rsquo;t connected, so nothing is being sent. Each email the store would have sent is listed below as &ldquo;not sent&rdquo;. Add RESEND_API_KEY and EMAIL_FROM to connect it.</Notice>}
      <Card title="Admin alerts"><NotificationForm n={n} /></Card>
      <Card title="Email templates" pad={false}>
        <ul className="divide-y divide-adm-line">
          {keys.map((k, i) => (
            <li key={k}>
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[13.5px]">
                  <span className="font-medium">{DEFAULT_TEMPLATES[k].label}</span>
                  <span className="flex items-center gap-2"><Badge tone={DEFAULT_TEMPLATES[k].audience === "customer" ? "blue" : "gold"}>{DEFAULT_TEMPLATES[k].audience === "customer" ? "To customer" : "To team"}</Badge>{!templates[i].enabled && <Badge tone="red">Off</Badge>}</span>
                </summary>
                <div className="border-t border-adm-line bg-[#fbfaf7] p-5"><TemplateForm tkey={k} t={templates[i]} vars={VARS} /></div>
              </details>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Email log" pad={false}>
        {log.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No emails yet.</p> : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[720px]"><thead><tr><th>When</th><th>To</th><th>Subject</th><th>Status</th></tr></thead>
              <tbody>{log.map((m) => <tr key={m.id}><td className="whitespace-nowrap text-neutral-600">{fmtDate(m.createdAt, true)}</td><td>{m.to}</td><td>{m.subject}{m.error && <span className="block text-[12px] text-red-700">{m.error}</span>}</td><td><Badge tone={m.status === "sent" ? "green" : m.status === "failed" ? "red" : "gray"}>{m.status === "not_configured" ? "not sent (no email service)" : m.status}</Badge></td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
