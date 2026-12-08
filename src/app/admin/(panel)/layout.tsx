import { and, count, eq, gte, isNotNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { can, ROLES, type Permission } from "@/lib/auth/permissions";
import { AdminShell, type Alert, type NavItem } from "@/components/admin/shell";

const NAV: (NavItem & { perm: Permission })[] = [
  { href: "/admin/dashboard", label: "Overview", icon: "overview", perm: "overview" },
  { href: "/admin/products", label: "Products", icon: "products", perm: "products" },
  { href: "/admin/inventory", label: "Inventory", icon: "inventory", perm: "inventory" },
  { href: "/admin/orders", label: "Orders", icon: "orders", perm: "orders" },
  { href: "/admin/payments", label: "Payments", icon: "payments", perm: "payments" },
  { href: "/admin/customers", label: "Customers", icon: "customers", perm: "customers" },
  { href: "/admin/coupons", label: "Discounts & Coupons", icon: "coupons", perm: "coupons" },
  { href: "/admin/shipping", label: "Shipping & Delivery", icon: "shipping", perm: "shipping" },
  { href: "/admin/content", label: "Website Content", icon: "content", perm: "content" },
  { href: "/admin/reviews", label: "Reviews", icon: "reviews", perm: "reviews" },
  { href: "/admin/reports", label: "Reports & Analytics", icon: "reports", perm: "reports" },
  { href: "/admin/administrators", label: "Administrators", icon: "admins", perm: "admins" },
  { href: "/admin/settings", label: "Settings", icon: "settings", perm: "settings" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [[newOrders], [lowStock], [failed], [pendingReviews], [discrepancies]] = await Promise.all([
    db.select({ n: count() }).from(schema.orders).where(and(eq(schema.orders.paymentStatus, "paid"), eq(schema.orders.fulfilmentStatus, "new"))),
    db
      .select({ n: count() })
      .from(schema.productVariants)
      .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
      .where(and(eq(schema.productVariants.active, true), eq(schema.products.status, "published"), sql`${schema.productVariants.stock} - ${schema.productVariants.reserved} <= ${schema.productVariants.lowStockThreshold}`)),
    db.select({ n: count() }).from(schema.payments).where(and(eq(schema.payments.status, "failed"), gte(schema.payments.createdAt, weekAgo))),
    db.select({ n: count() }).from(schema.reviews).where(eq(schema.reviews.status, "pending")),
    db.select({ n: count() }).from(schema.payments).where(isNotNull(schema.payments.discrepancy)),
  ]);
  const r = admin.role;
  const nav = NAV.filter((n) => can(r, n.perm)).map(({ perm, ...n }) => ({
    ...n,
    badge: perm === "orders" ? newOrders.n : perm === "reviews" ? pendingReviews.n : perm === "inventory" ? lowStock.n : undefined,
  }));
  const alerts: Alert[] = [
    can(r, "orders") && { href: "/admin/orders?fulfilment=new&payment=paid", label: "Paid orders to process", count: newOrders.n, tone: "blue" as const },
    can(r, "inventory") && { href: "/admin/inventory?filter=low", label: "Low or out of stock", count: lowStock.n, tone: "amber" as const },
    can(r, "payments") && { href: "/admin/payments?status=failed", label: "Failed payments (7 days)", count: failed.n, tone: "red" as const },
    can(r, "payments") && { href: "/admin/payments?discrepancy=1", label: "Payment discrepancies", count: discrepancies.n, tone: "red" as const },
    can(r, "reviews") && { href: "/admin/reviews?status=pending", label: "Reviews awaiting moderation", count: pendingReviews.n, tone: "amber" as const },
  ].filter(Boolean) as Alert[];
  const quick = [
    can(r, "products") && { href: "/admin/products/new", label: "Add a product" },
    can(r, "orders") && { href: "/admin/orders", label: "View orders" },
    can(r, "coupons") && { href: "/admin/coupons/new", label: "Create a coupon" },
    can(r, "content") && { href: "/admin/content", label: "Edit homepage content" },
    can(r, "reports") && { href: "/admin/reports", label: "Open reports" },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <AdminShell nav={nav} alerts={alerts} quick={quick} admin={{ name: admin.name, email: admin.email, roleLabel: ROLES[admin.role].label }}>
      {children}
    </AdminShell>
  );
}
