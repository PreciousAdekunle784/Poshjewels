import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const tabs = [
    can(admin.role, "settings") && ["/admin/settings", "Store"],
    can(admin.role, "settings") && ["/admin/settings/payments", "Payments"],
    can(admin.role, "shipping") && ["/admin/shipping", "Shipping"],
    can(admin.role, "settings") && ["/admin/settings/notifications", "Notifications"],
    can(admin.role, "settings") && ["/admin/settings/activity", "Activity log"],
  ].filter(Boolean) as [string, string][];
  return (
    <div className="space-y-5">
      <nav className="flex flex-wrap gap-1 border-b border-adm-line pb-3" aria-label="Settings">
        {tabs.map(([href, label]) => <Link key={href} href={href} className="rounded-md px-3 py-1.5 text-[13.5px] font-medium text-neutral-700 hover:bg-neutral-100">{label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
