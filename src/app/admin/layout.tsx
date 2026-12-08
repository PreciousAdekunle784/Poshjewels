import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s · POSH JEWELS Admin" }, robots: { index: false, follow: false } };

/** The admin area: a separate, light workspace with none of the storefront's chrome. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-root min-h-screen">{children}</div>;
}
