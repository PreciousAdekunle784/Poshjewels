import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { getSetting } from "@/lib/server/settings";
import { paymentMode, paymentEnvironment } from "@/lib/server/payments";
import { emailConfigured } from "@/lib/server/email";
import { configuredSiteUrl, siteUrl } from "@/lib/site-url";
import { databaseStatus, mb } from "@/lib/server/db-status";
import { Badge, Card, Notice, PageHeader } from "@/components/admin/ui";
import { PaymentMethodsForm } from "../forms";

export const metadata: Metadata = { title: "Payment settings" };

const Row = ({ label, ok, detail }: { label: string; ok: boolean; detail: React.ReactNode }) => (
  <li className="flex flex-wrap items-start justify-between gap-3 border-b border-adm-line py-3 last:border-0">
    <span><span className="block text-[14px] font-medium">{label}</span><span className="text-[13px] text-neutral-600">{detail}</span></span>
    <Badge tone={ok ? "green" : "amber"}>{ok ? "Connected" : "Not set"}</Badge>
  </li>
);

/** Shows what is configured, never the secret values themselves. */
export default async function PaymentSettingsPage() {
  await requireAdmin("settings");
  const mode = paymentMode();
  const payments = await getSetting("payments");
  const url = siteUrl();
  const dbs = await databaseStatus();
  return (
    <>
      <PageHeader title="Payments & integrations" description="Connection status of the services the store relies on. Secret keys are set as environment variables in Vercel and are never shown here." />
      {mode === "sandbox" && <Notice tone="warn">TEST SANDBOX is active (PAYMENTS_SANDBOX=1). Customers can&rsquo;t pay for real. Remove it and add Flutterwave keys before launch.</Notice>}
      <Card title="Status">
        <ul>
          <Row label="Flutterwave payments" ok={mode === "flutterwave"} detail={mode === "flutterwave" ? <>Environment: <strong>{paymentEnvironment() === "test" ? "Test mode (no real money)" : "Live"}</strong></> : "Set FLW_SECRET_KEY (and FLW_SECRET_HASH for webhooks)."} />
          <Row label="Payment webhook" ok={Boolean(process.env.FLW_SECRET_HASH)} detail={<>In Flutterwave → Settings → Webhooks, set the URL to <code className="font-mono">{url}/api/webhooks/flutterwave</code> and a secret hash equal to FLW_SECRET_HASH.</>} />
          <Row label="Email (Resend)" ok={emailConfigured()} detail="Set RESEND_API_KEY and EMAIL_FROM (an address on a domain verified in Resend)." />
          <Row
            label={dbs.supabase ? "Database (Supabase)" : "Database"}
            ok={dbs.ok && dbs.configured}
            detail={
              !dbs.ok ? <span className="whitespace-pre-line text-red-700">{dbs.error}</span>
              : !dbs.configured ? "Using the local development database. In Vercel, set DATABASE_URL to your Supabase connection string."
              : <>Connected to <code className="font-mono">{dbs.host}</code> ({dbs.ms} ms). {dbs.photos} photo{dbs.photos === 1 ? "" : "s"} stored ({mb(dbs.photoBytes)}){dbs.sizeBytes ? <>; database size {mb(dbs.sizeBytes)}{dbs.supabase ? " (Supabase's free plan allows 500 MB)" : ""}</> : null}.</>
            }
          />
          <Row label="Scheduled clean-up" ok={Boolean(process.env.CRON_SECRET)} detail="Set CRON_SECRET so the daily job can release stock held by abandoned checkouts (it is also released automatically during normal use)." />
          <Row label="Site address" ok={Boolean(configuredSiteUrl())} detail={<>Set NEXT_SITE_URL in Vercel to your shop&rsquo;s address; it is used in emails and payment links. Currently: <code className="font-mono">{url}</code></>} />
        </ul>
      </Card>
      <Card title="Payment methods offered at checkout"><PaymentMethodsForm methods={payments.methods} /></Card>
    </>
  );
}
