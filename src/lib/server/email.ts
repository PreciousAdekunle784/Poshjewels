import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatPence } from "@/lib/money";

/**
 * Email via Resend (https://resend.com). Needs RESEND_API_KEY and EMAIL_FROM (an address on a
 * domain verified in Resend, e.g. "POSH JEWELS <orders@poshjewels.co.uk>").
 * Every attempt is written to email_log. Without configuration nothing is sent and the log says
 * "not_configured": delivery is never simulated.
 */
export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export type TemplateKey =
  | "order_placed"
  | "payment_received"
  | "payment_failed"
  | "order_processing"
  | "order_shipped"
  | "order_delivered"
  | "order_ready_collection"
  | "order_collected"
  | "order_cancelled"
  | "order_refunded"
  | "admin_new_order"
  | "low_stock";

/** Defaults; the subject, heading and body of each can be edited in Settings → Notifications. */
export const DEFAULT_TEMPLATES: Record<TemplateKey, { label: string; audience: "customer" | "admin"; subject: string; heading: string; body: string }> = {
  order_placed: {
    label: "Order placed",
    audience: "customer",
    subject: "We've received your order {{order_number}}",
    heading: "Thank you, {{name}}",
    body: "We've received your order {{order_number}}. As soon as your payment is confirmed we'll start preparing it.\n\nEvery piece is checked for quality before it leaves us.",
  },
  payment_received: {
    label: "Payment received",
    audience: "customer",
    subject: "Payment confirmed for order {{order_number}}",
    heading: "Your payment is confirmed",
    body: "Thank you, {{name}}. We've received your payment of {{total}} for order {{order_number}}, and we're preparing your pieces now.\n\nWelcome to the Posh Jewels family.",
  },
  payment_failed: {
    label: "Payment unsuccessful",
    audience: "customer",
    subject: "Your payment for order {{order_number}} didn't go through",
    heading: "Your payment didn't go through",
    body: "Hi {{name}}, the payment for order {{order_number}} wasn't completed, so nothing has been charged for it. Your pieces are no longer reserved.\n\nYou're welcome to place your order again whenever you're ready.",
  },
  order_processing: {
    label: "Order processing",
    audience: "customer",
    subject: "Your order {{order_number}} is being prepared",
    heading: "We're preparing your order",
    body: "Hi {{name}}, your order {{order_number}} is being carefully prepared. We'll let you know as soon as it's on its way, or ready to collect.",
  },
  order_shipped: {
    label: "Order dispatched",
    audience: "customer",
    subject: "Your order {{order_number}} is on its way",
    heading: "Your order is on its way",
    body: "Hi {{name}}, your order {{order_number}} has been dispatched via {{delivery_method}}.\n\n{{tracking}}",
  },
  order_delivered: {
    label: "Order delivered",
    audience: "customer",
    subject: "Your order {{order_number}} has been delivered",
    heading: "Your order has arrived",
    body: "Hi {{name}}, your order {{order_number}} has been delivered. We hope you love your pieces.\n\nWe'd be grateful for your feedback: it helps us keep improving.",
  },
  order_ready_collection: {
    label: "Ready for collection (bus stop)",
    audience: "customer",
    subject: "Your order {{order_number}} is ready to collect",
    heading: "Your order is ready to collect",
    body: "Hi {{name}}, your order {{order_number}} is ready to collect from {{collection_point}}.\n\n{{collection_details}}\n\nPlease have your order number with you.",
  },
  order_collected: {
    label: "Order collected (bus stop)",
    audience: "customer",
    subject: "Thank you for collecting order {{order_number}}",
    heading: "Enjoy your pieces",
    body: "Hi {{name}}, thank you for collecting your order {{order_number}}. We hope you love your pieces.\n\nWe'd be grateful for your feedback: it helps us keep improving.",
  },
  order_cancelled: {
    label: "Order cancelled",
    audience: "customer",
    subject: "Your order {{order_number}} has been cancelled",
    heading: "Your order has been cancelled",
    body: "Hi {{name}}, your order {{order_number}} has been cancelled. If you were charged, we'll be in touch about your refund.\n\nIf you have any questions, just reply to this email.",
  },
  order_refunded: {
    label: "Refund issued",
    audience: "customer",
    subject: "A refund for order {{order_number}} has been issued",
    heading: "Your refund is on its way",
    body: "Hi {{name}}, we've issued a refund of {{refund_amount}} for order {{order_number}}. Depending on your bank it can take a few working days to appear.",
  },
  admin_new_order: {
    label: "New paid order (to admin)",
    audience: "admin",
    subject: "New order {{order_number}}: {{total}}",
    heading: "New paid order",
    body: "{{name}} ({{email}}) has paid {{total}} for order {{order_number}}.",
  },
  low_stock: {
    label: "Low stock alert (to admin)",
    audience: "admin",
    subject: "Low stock: {{items_count}} item(s) need attention",
    heading: "Low stock alert",
    body: "These items have reached their low-stock threshold:\n\n{{items}}",
  },
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => vars[k] ?? "");

export async function getTemplate(key: TemplateKey) {
  const [row] = await db.select().from(schema.emailTemplates).where(eq(schema.emailTemplates.key, key)).limit(1);
  const d = DEFAULT_TEMPLATES[key];
  return { subject: row?.subject ?? d.subject, heading: row?.heading ?? d.heading, body: row?.body ?? d.body, enabled: row?.enabled ?? true };
}

export type OrderSummary = {
  items: { title: string; variantTitle: string | null; quantity: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  currency: string;
  link?: string;
};

/** Branded HTML email: ivory page, black type, a gold rule, the monogram wordmark. */
export function renderEmail(heading: string, bodyText: string, opts: { summary?: OrderSummary; button?: { label: string; href: string } } = {}) {
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#3b352d">${esc(p).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#8a6d1a">$1</a>')}</p>`)
    .join("");
  const s = opts.summary;
  const money = (n: number) => esc(formatPence(n, s?.currency ?? "GBP"));
  const summary = s
    ? `<table role="presentation" width="100%" style="border-collapse:collapse;margin:8px 0 20px;font-size:14px;color:#2a251f">
        ${s.items.map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e8dfcc">${esc(i.title)}${i.variantTitle ? `<br><span style="color:#8a8174;font-size:12px">${esc(i.variantTitle)}</span>` : ""}</td><td style="padding:10px 0;border-bottom:1px solid #e8dfcc;text-align:center;color:#8a8174">× ${i.quantity}</td><td style="padding:10px 0;border-bottom:1px solid #e8dfcc;text-align:right">${money(i.lineTotal)}</td></tr>`).join("")}
        <tr><td colspan="2" style="padding:8px 0 0;color:#8a8174">Subtotal</td><td style="padding:8px 0 0;text-align:right">${money(s.subtotal)}</td></tr>
        ${s.discount ? `<tr><td colspan="2" style="padding:4px 0 0;color:#8a8174">Discount</td><td style="padding:4px 0 0;text-align:right">−${money(s.discount)}</td></tr>` : ""}
        <tr><td colspan="2" style="padding:4px 0 0;color:#8a8174">Delivery</td><td style="padding:4px 0 0;text-align:right">${s.deliveryFee ? money(s.deliveryFee) : "Free"}</td></tr>
        <tr><td colspan="2" style="padding:10px 0 0;font-weight:600">Total</td><td style="padding:10px 0 0;text-align:right;font-weight:600">${money(s.total)}</td></tr>
      </table>`
    : "";
  const button = opts.button ?? (s?.link ? { label: "View your order", href: s.link } : undefined);
  const btn = button
    ? `<p style="margin:8px 0 24px"><a href="${esc(button.href)}" style="display:inline-block;background:#d4af37;color:#0b0a08;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:600;padding:14px 26px;border-radius:999px">${esc(button.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f5f1e8;font-family:Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" style="background:#f5f1e8;padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #e8dfcc">
      <tr><td style="background:#0b0a08;padding:26px 32px;text-align:center">
        <div style="font-family:Georgia,serif;letter-spacing:6px;color:#d4af37;font-size:20px">POSH JEWELS</div>
        <div style="font-family:Georgia,serif;font-style:italic;color:#e8d4ae;font-size:13px;margin-top:6px">Your Beauty, Our Pride</div>
      </td></tr>
      <tr><td style="padding:32px">
        <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;margin:0 0 18px;color:#0b0a08">${esc(heading)}</h1>
        <div style="width:40px;height:1px;background:#d4af37;margin:0 0 22px"></div>
        ${paragraphs}${summary}${btn}
      </td></tr>
      <tr><td style="padding:20px 32px;border-top:1px solid #e8dfcc;font-size:12px;color:#8a8174;text-align:center">Quality &amp; Durability · POSH JEWELS</td></tr>
    </table>
  </td></tr></table></body></html>`;
}

export async function sendEmail(args: { to: string; subject: string; html: string; template: string; orderId?: number | null }) {
  const base = { template: args.template, to: args.to, subject: args.subject, orderId: args.orderId ?? null };
  if (!emailConfigured()) {
    await db.insert(schema.emailLog).values({ ...base, status: "not_configured", error: "RESEND_API_KEY / EMAIL_FROM are not set" });
    return { ok: false as const, reason: "not_configured" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [args.to], subject: args.subject, html: args.html, reply_to: process.env.EMAIL_REPLY_TO || undefined }),
      signal: AbortSignal.timeout(10000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      await db.insert(schema.emailLog).values({ ...base, status: "failed", error: data.message ?? `HTTP ${res.status}` });
      return { ok: false as const, reason: "failed" };
    }
    await db.insert(schema.emailLog).values({ ...base, status: "sent", providerId: data.id ?? null });
    return { ok: true as const };
  } catch (e) {
    await db.insert(schema.emailLog).values({ ...base, status: "failed", error: e instanceof Error ? e.message : String(e) });
    return { ok: false as const, reason: "failed" };
  }
}

/** Renders a stored/default template with variables and sends it. Disabled templates are skipped (and logged). */
export async function sendTemplate(key: TemplateKey, to: string, vars: Record<string, string>, opts: { summary?: OrderSummary; button?: { label: string; href: string }; orderId?: number | null } = {}) {
  const t = await getTemplate(key);
  const subject = fill(t.subject, vars);
  if (!t.enabled) {
    await db.insert(schema.emailLog).values({ template: key, to, subject, status: "disabled", orderId: opts.orderId ?? null });
    return { ok: false as const, reason: "disabled" };
  }
  const html = renderEmail(fill(t.heading, vars), fill(t.body, vars), opts);
  return sendEmail({ to, subject, html, template: key, orderId: opts.orderId });
}
