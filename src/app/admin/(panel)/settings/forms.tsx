"use client";

import { useActionState } from "react";
import { saveNotificationSettings, savePaymentSettings, saveStoreSettings, saveTemplate } from "@/lib/server/actions/settings";
import { changeOwnPassword, revokeSession } from "@/lib/server/actions/admins";
import { FormMessage, PasswordInput, SubmitButton, ActionForm } from "@/components/admin/form-bits";
import { ImageField } from "@/components/admin/image-field";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function StoreForm({ store, inventory }: { store: { name: string; email: string; phone: string; address: string; currency: string; timezone: string; logoUrl: string }; inventory: { reservationMinutes: number; restockOnCancel: boolean; restockOnRefund: boolean } }) {
  const [state, action] = useActionState(saveStoreSettings, undefined);
  return (
    <ActionForm action={action} state={state} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <label><span className="adm-label">Store name</span><input name="name" defaultValue={store.name} required className="adm-input" /></label>
      <label><span className="adm-label">Business email</span><input name="email" type="email" defaultValue={store.email} className="adm-input" /><span className="adm-hint block">Shown on invoices.</span></label>
      <label><span className="adm-label">Business phone</span><input name="phone" defaultValue={store.phone} className="adm-input" /></label>
      <label><span className="adm-label">Time zone</span><input name="timezone" defaultValue={store.timezone} className="adm-input" /></label>
      <label className="sm:col-span-2"><span className="adm-label">Business address</span><textarea name="address" defaultValue={store.address} className="adm-input min-h-[70px]" /><span className="adm-hint block">Shown on invoices.</span></label>
      <div className="sm:col-span-2"><ImageField name="logoUrl" defaultValue={store.logoUrl} label="Store logo (mark)" /></div>
      <label><span className="adm-label">Currency</span><input value={store.currency} disabled className="adm-input" /><span className="adm-hint block">GBP, charged through Flutterwave. Changing currency requires repricing every product.</span></label>
      <div className="sm:col-span-2 mt-2 border-t border-adm-line pt-4"><p className="text-[14px] font-semibold">Inventory policy</p></div>
      <label><span className="adm-label">Hold stock during checkout (minutes)</span><input name="reservationMinutes" type="number" min={5} max={240} defaultValue={inventory.reservationMinutes} className="adm-input" /><span className="adm-hint block">Items are reserved while the customer pays, then released if they don&rsquo;t.</span></label>
      <div className="space-y-2 self-center">
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="restockOnCancel" defaultChecked={inventory.restockOnCancel} className="h-4 w-4 accent-[#16130f]" /> Return items to stock when an order is cancelled</label>
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="restockOnRefund" defaultChecked={inventory.restockOnRefund} className="h-4 w-4 accent-[#16130f]" /> Tick &ldquo;return to stock&rdquo; by default when refunding</label>
      </div>
      <div className="sm:col-span-2 sm:justify-self-end"><SubmitButton>Save settings</SubmitButton></div>
    </ActionForm>
  );
}

const METHODS: [string, string][] = [["card", "Cards"], ["banktransfer", "Bank transfer"], ["ussd", "USSD (Nigeria)"], ["account", "Bank account"], ["applepay", "Apple Pay"], ["googlepay", "Google Pay"], ["opay", "OPay"]];
export function PaymentMethodsForm({ methods }: { methods: string[] }) {
  const [state, action] = useActionState(savePaymentSettings, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-3">
      <FormMessage state={state} />
      <div className="grid gap-2 sm:grid-cols-2">{METHODS.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="methods" value={k} defaultChecked={methods.includes(k)} className="h-4 w-4 accent-[#16130f]" /> {l}</label>)}</div>
      <p className="adm-hint">Flutterwave shows only the methods your account and the customer&rsquo;s currency support.</p>
      <SubmitButton className="adm-btn adm-btn-secondary">Save methods</SubmitButton>
    </ActionForm>
  );
}

export function NotificationForm({ n }: { n: { adminEmails: string[]; newOrderAlerts: boolean; lowStockAlerts: boolean } }) {
  const [state, action] = useActionState(saveNotificationSettings, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-3">
      <FormMessage state={state} />
      <label className="block"><span className="adm-label">Send admin alerts to</span><input name="adminEmails" defaultValue={n.adminEmails.join(", ")} className="adm-input" placeholder="Leave blank to use the Super Admins' emails" /></label>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="newOrderAlerts" defaultChecked={n.newOrderAlerts} className="h-4 w-4 accent-[#16130f]" /> Email me when a new order is paid</label>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="lowStockAlerts" defaultChecked={n.lowStockAlerts} className="h-4 w-4 accent-[#16130f]" /> Email me when stock reaches its low-stock threshold</label>
      <SubmitButton className="adm-btn adm-btn-secondary">Save preferences</SubmitButton>
    </ActionForm>
  );
}

export function TemplateForm({ tkey, t, vars }: { tkey: string; t: { subject: string; heading: string; body: string; enabled: boolean }; vars: string }) {
  const [state, action] = useActionState(saveTemplate, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="key" value={tkey} />
      <label className="block"><span className="adm-label">Subject</span><input name="subject" defaultValue={t.subject} className="adm-input" /></label>
      <label className="block"><span className="adm-label">Heading</span><input name="heading" defaultValue={t.heading} className="adm-input" /></label>
      <label className="block"><span className="adm-label">Message</span><textarea name="body" defaultValue={t.body} className="adm-input min-h-[120px]" /><span className="adm-hint block">Placeholders: {vars}. Order emails also include the order summary and a link automatically.</span></label>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="enabled" defaultChecked={t.enabled} className="h-4 w-4 accent-[#16130f]" /> Send this email</label>
      <div className="flex flex-wrap gap-2">
        <SubmitButton name="intent" value="save" className="adm-btn adm-btn-primary adm-btn-sm">Save</SubmitButton>
        <SubmitButton name="intent" value="test" className="adm-btn adm-btn-secondary adm-btn-sm" pending="Sending…">Save &amp; send me a test</SubmitButton>
        <SubmitButton name="intent" value="reset" className="adm-btn adm-btn-sm text-neutral-600">Reset to default</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState(changeOwnPassword, undefined);
  return (
    <ActionForm resetOnOk action={action} state={state} className="grid gap-3 sm:max-w-md">
      <FormMessage state={state} />
      <div><label className="adm-label" htmlFor="cur">Current password</label><PasswordInput id="cur" name="current" autoComplete="current-password" /></div>
      <div><label className="adm-label" htmlFor="np">New password</label><PasswordInput id="np" name="password" autoComplete="new-password" /><p className="adm-hint">At least 12 characters, mixing letters with numbers or symbols.</p></div>
      <div><label className="adm-label" htmlFor="cp">Confirm new password</label><PasswordInput id="cp" name="confirm" autoComplete="new-password" /></div>
      <SubmitButton className="adm-btn adm-btn-primary justify-self-start">Change password</SubmitButton>
    </ActionForm>
  );
}

export function RevokeButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <button className="adm-btn adm-btn-secondary adm-btn-sm" disabled={pending} onClick={() => start(async () => { await revokeSession(token); router.refresh(); })}>Sign out</button>;
}
