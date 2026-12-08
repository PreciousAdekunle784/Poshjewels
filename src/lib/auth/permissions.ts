/**
 * Role-based access control. Every admin page and every admin action checks one of these
 * permissions on the server. Only super admins manage administrators, settings, refunds and
 * manual payment reconciliation.
 */
export const PERMISSIONS = [
  "overview",
  "products",
  "inventory",
  "orders",
  "payments",
  "payments.refund",
  "payments.reconcile",
  "customers",
  "coupons",
  "shipping",
  "content",
  "reviews",
  "reports",
  "admins",
  "settings",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export type Role = "super_admin" | "store_manager" | "order_manager" | "content_manager";

export const ROLES: Record<Role, { label: string; description: string; permissions: readonly Permission[] }> = {
  super_admin: { label: "Super Admin", description: "Full access, including administrators, settings, refunds and payment reconciliation.", permissions: PERMISSIONS },
  store_manager: {
    label: "Store Manager",
    description: "Orders, products, inventory, customers, delivery, coupons, reviews and reports.",
    permissions: ["overview", "products", "inventory", "orders", "payments", "customers", "coupons", "shipping", "reviews", "reports"],
  },
  order_manager: { label: "Order Manager", description: "Order processing and fulfilment.", permissions: ["orders"] },
  content_manager: { label: "Content Manager", description: "Website content, banners, product presentation and reviews.", permissions: ["content", "products", "reviews"] },
};

export const can = (role: Role, permission: Permission) => ROLES[role].permissions.includes(permission);

/** Where each role lands after signing in. */
export const homeFor = (role: Role) => (can(role, "overview") ? "/admin/dashboard" : can(role, "orders") ? "/admin/orders" : "/admin/content");
