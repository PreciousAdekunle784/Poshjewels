"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";
import { getSetting, saveSetting } from "@/lib/server/settings";
import { DEFAULT_TEMPLATES, emailConfigured, renderEmail, sendEmail, type TemplateKey } from "@/lib/server/email";

export type SetState = { error?: string; ok?: string } | undefined;
const fail = (e: unknown): SetState => ({ error: e instanceof AuthError ? e.message : e instanceof Error ? e.message : "Couldn't save." });

export async function saveStoreSettings(_prev: SetState, form: FormData): Promise<SetState> {
  try {
    const admin = await authorize("settings");
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        email: z.union([z.literal(""), z.email()]),
        phone: z.string().trim().max(40),
        address: z.string().trim().max(400),
        timezone: z.string().trim().max(60),
        logoUrl: z.string().trim().max(1000),
        reservationMinutes: z.coerce.number().int().min(5).max(240),
      })
      .safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: "Check the store details (a valid email, and a hold time between 5 and 240 minutes)." };
    const d = parsed.data;
    const store = await getSetting("store");
    await saveSetting("store", { ...store, name: d.name, email: d.email, phone: d.phone, address: d.address, timezone: d.timezone || "Europe/London", logoUrl: d.logoUrl || store.logoUrl });
    await saveSetting("inventory", { reservationMinutes: d.reservationMinutes, restockOnCancel: form.get("restockOnCancel") === "on", restockOnRefund: form.get("restockOnRefund") === "on" });
    await audit(admin.id, "settings.store", "Updated store information and inventory policy");
    revalidatePath("/admin/settings");
    return { ok: "Settings saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function savePaymentSettings(_prev: SetState, form: FormData): Promise<SetState> {
  try {
    const admin = await authorize("settings");
    const allowed = ["card", "banktransfer", "ussd", "applepay", "googlepay", "account", "opay"];
    const methods = form.getAll("methods").map(String).filter((m) => allowed.includes(m));
    if (!methods.length) return { error: "Enable at least one payment method." };
    await saveSetting("payments", { methods });
    revalidatePath("/admin/settings", "layout");
    await audit(admin.id, "settings.payments", `Enabled payment methods: ${methods.join(", ")}`);
    return { ok: "Payment methods saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveNotificationSettings(_prev: SetState, form: FormData): Promise<SetState> {
  try {
    const admin = await authorize("settings");
    const emails = String(form.get("adminEmails") ?? "").split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
    if (emails.some((e) => !z.email().safeParse(e).success)) return { error: "One of the alert email addresses isn't valid." };
    await saveSetting("notifications", { adminEmails: emails, newOrderAlerts: form.get("newOrderAlerts") === "on", lowStockAlerts: form.get("lowStockAlerts") === "on" });
    revalidatePath("/admin/settings", "layout");
    await audit(admin.id, "settings.notifications", "Updated notification preferences");
    return { ok: "Notification preferences saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveTemplate(_prev: SetState, form: FormData): Promise<SetState> {
  try {
    const admin = await authorize("settings");
    const key = String(form.get("key")) as TemplateKey;
    if (!(key in DEFAULT_TEMPLATES)) return { error: "Unknown template." };
    if (form.get("intent") === "reset") {
      const { eq } = await import("drizzle-orm");
      await db.delete(schema.emailTemplates).where(eq(schema.emailTemplates.key, key));
      await audit(admin.id, "settings.email_template", `Reset email template “${DEFAULT_TEMPLATES[key].label}” to default`);
      revalidatePath("/admin/settings/notifications");
      return { ok: "Template reset to the default." };
    }
    const subject = String(form.get("subject") ?? "").trim().slice(0, 200);
    const heading = String(form.get("heading") ?? "").trim().slice(0, 200);
    const body = String(form.get("body") ?? "").trim().slice(0, 5000);
    if (!subject || !heading || !body) return { error: "Subject, heading and message are all needed." };
    const enabled = form.get("enabled") === "on";
    await db.insert(schema.emailTemplates).values({ key, subject, heading, body, enabled }).onConflictDoUpdate({ target: schema.emailTemplates.key, set: { subject, heading, body, enabled, updatedAt: new Date() } });
    await audit(admin.id, "settings.email_template", `Updated email template “${DEFAULT_TEMPLATES[key].label}”${enabled ? "" : " (disabled)"}`);
    revalidatePath("/admin/settings/notifications");
    if (form.get("intent") === "test") {
      if (!emailConfigured()) return { error: "Saved, but a test can't be sent: email isn't connected (RESEND_API_KEY, EMAIL_FROM)." };
      const sample: Record<string, string> = { name: "Jane", email: admin.email, order_number: "PJ-TEST-0001", total: "£68", delivery_method: "Royal Mail Tracked 48", tracking: "Tracking: Royal Mail AB123456789GB", refund_amount: "£20", items: "• Sample item: 2 available", items_count: "1", reset_link: "https://example.com/reset", order_link: "https://example.com/order", collection_point: "Stratford Bus Station, London, E15 1AZ", collection_details: "Where to meet: Stop E, by the shelter\nCollection times: Saturdays 12–4pm" };
      const fill = (t: string) => t.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => sample[k] ?? "");
      const r = await sendEmail({ to: admin.email, subject: `[Test] ${fill(subject)}`, html: renderEmail(fill(heading), fill(body)), template: `test:${key}` });
      return r.ok ? { ok: `Saved, and a test was sent to ${admin.email}.` } : { error: "Saved, but the test email failed. See the email log." };
    }
    revalidatePath("/admin/settings/notifications");
    return { ok: "Template saved." };
  } catch (e) {
    return fail(e);
  }
}
