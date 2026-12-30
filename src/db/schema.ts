/**
 * POSH JEWELS — database schema (PostgreSQL, Drizzle ORM).
 *
 * One source of truth for the storefront and the admin dashboard. Money is stored as integers in
 * minor units (pence) to avoid floating-point errors. Stock lives on variants: `stock` is what is on
 * the shelf, `reserved` is held by unpaid orders during checkout. Available = stock − reserved.
 *
 * Change this file, then run `npm run db:generate` to create a migration (see drizzle/).
 */
import { sql } from "drizzle-orm";
import {
  customType,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

// ── Administrators, sessions and security ─────────────────────────────────────

export const adminRole = pgEnum("admin_role", ["super_admin", "store_manager", "order_manager", "content_manager"]);

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: adminRole("role").notNull(),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Session tokens are stored hashed (SHA-256); the raw token only ever lives in the HttpOnly cookie. */
export const adminSessions = pgTable(
  "admin_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    adminId: integer("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId)],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    ip: text("ip"),
    success: boolean("success").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("login_attempts_email_idx").on(t.email, t.createdAt), index("login_attempts_ip_idx").on(t.ip, t.createdAt)],
);

export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  adminId: integer("admin_id")
    .notNull()
    .references(() => admins.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    details: jsonb("details"),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt), index("audit_logs_entity_idx").on(t.entityType, t.entityId)],
);

// ── Catalogue ─────────────────────────────────────────────────────────────────

/** Departments are top-level categories (parentId null); categories sit under a department. */
export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    parentId: integer("parent_id"),
    handle: text("handle").notNull(),
    name: text("name").notNull(),
    tagline: text("tagline").notNull().default(""),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url"),
    imageAlt: text("image_alt").notNull().default(""),
    imagePosition: text("image_position"),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("categories_parent_handle_uq").on(sql`coalesce(${t.parentId}, 0)`, t.handle), index("categories_parent_idx").on(t.parentId)],
);

export const productStatus = pgEnum("product_status", ["draft", "published", "archived"]);

export type ProductOptionDef = { name: string; values: string[] };
export type Spec = { label: string; value: string };

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    handle: text("handle").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    details: jsonb("details").$type<string[]>().notNull().default([]),
    specs: jsonb("specs").$type<Spec[]>().notNull().default([]),
    options: jsonb("options").$type<ProductOptionDef[]>().notNull().default([]),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    status: productStatus("status").notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    newArrival: boolean("new_arrival").notNull().default(false),
    bestSeller: boolean("best_seller").notNull().default(false),
    /** Development sample imported by `npm run db:seed-samples`; never a real product. */
    isSample: boolean("is_sample").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("products_status_idx").on(t.status), index("products_category_idx").on(t.categoryId), index("products_created_idx").on(t.createdAt)],
);

export const productImages = pgTable(
  "product_images",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    position: text("position"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId, t.sortOrder)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Default"),
    optionValues: jsonb("option_values").$type<Record<string, string>>().notNull().default({}),
    sku: text("sku").unique(),
    /** Regular price, pence. */
    price: integer("price").notNull(),
    /** Discounted price, pence; when set, the regular price shows struck through. */
    salePrice: integer("sale_price"),
    stock: integer("stock").notNull().default(0),
    reserved: integer("reserved").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(3),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("product_variants_product_idx").on(t.productId),
    check("variant_stock_nonneg", sql`${t.stock} >= 0`),
    check("variant_reserved_nonneg", sql`${t.reserved} >= 0`),
    check("variant_price_nonneg", sql`${t.price} >= 0`),
    check("variant_sale_lt_price", sql`${t.salePrice} is null or (${t.salePrice} >= 0 and ${t.salePrice} < ${t.price})`),
  ],
);

export const stockReason = pgEnum("stock_reason", ["initial", "manual_increase", "manual_decrease", "manual_set", "sale", "cancel_restock", "refund_restock", "variant_removed"]);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: serial("id").primaryKey(),
    variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    change: integer("change").notNull(),
    stockAfter: integer("stock_after").notNull(),
    reason: stockReason("reason").notNull(),
    orderId: integer("order_id"),
    adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("stock_movements_variant_idx").on(t.variantId, t.createdAt), index("stock_movements_created_idx").on(t.createdAt)],
);

// ── Customers ─────────────────────────────────────────────────────────────────

/**
 * A delivery address, or, when kind is "collection", a copy of the bus stop collection point taken
 * when the order was placed (later edits to the stop don't change past orders).
 */
export type Address = {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postcode?: string;
  country: string;
  /** Home delivery: the popular bus stop or landmark nearest the address, to help the driver. */
  busStop?: string;
  kind?: "delivery" | "collection";
  /** Collection: where exactly to meet, and when, in the store's own words. */
  directions?: string;
  times?: string;
};

export const customers = pgTable(
  "customers",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    phone: text("phone"),
    lastAddress: jsonb("last_address").$type<Address>(),
    status: text("status").notNull().default("active"), // active | blocked
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("customers_created_idx").on(t.createdAt)],
);

export const customerNotes = pgTable("customer_notes", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  createdAt: createdAt(),
});

// ── Shipping ──────────────────────────────────────────────────────────────────

export const shippingZones = pgTable("shipping_zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** ISO 3166-1 alpha-2 country codes, e.g. ["GB"], ["NG"]. "*" matches any country. */
  countries: jsonb("countries").$type<string[]>().notNull().default([]),
  /** For location-based zones (e.g. Nigerian states). Empty = the whole country. */
  states: jsonb("states").$type<string[]>().notNull().default([]),
  /** Optional city list within the states. Empty = all cities. */
  cities: jsonb("cities").$type<string[]>().notNull().default([]),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

export const shippingRates = pgTable(
  "shipping_rates",
  {
    id: serial("id").primaryKey(),
    zoneId: integer("zone_id")
      .notNull()
      .references(() => shippingZones.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    price: integer("price").notNull(),
    /** Free when the order subtotal (after discount) reaches this amount, pence. */
    freeOver: integer("free_over"),
    minDays: integer("min_days"),
    maxDays: integer("max_days"),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("shipping_rates_zone_idx").on(t.zoneId), check("shipping_price_nonneg", sql`${t.price} >= 0`)],
);

/** Bus stops where customers can collect their order instead of home delivery (UK). */
export const pickupPoints = pgTable(
  "pickup_points",
  {
    id: serial("id").primaryKey(),
    /** The bus stop, e.g. "Stratford Bus Station, Stop E". */
    name: text("name").notNull(),
    town: text("town").notNull(),
    postcode: text("postcode").notNull().default(""),
    /** Where exactly to meet, e.g. "By the shelter on Great Eastern Road". */
    directions: text("directions").notNull().default(""),
    /** When collections happen, e.g. "Saturdays 12–4pm, by arrangement". */
    times: text("times").notNull().default(""),
    price: integer("price").notNull().default(0),
    /** Free when the order subtotal (after discount) reaches this amount, pence. */
    freeOver: integer("free_over"),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [check("pickup_price_nonneg", sql`${t.price} >= 0`)],
);

// ── Coupons ───────────────────────────────────────────────────────────────────

export const discountType = pgEnum("discount_type", ["percent", "fixed"]);

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull().default(""),
  type: discountType("type").notNull(),
  /** Percent (1–100) or fixed amount in pence. */
  value: integer("value").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  minOrder: integer("min_order"),
  maxDiscount: integer("max_discount"),
  usageLimit: integer("usage_limit"),
  perCustomerLimit: integer("per_customer_limit"),
  productIds: jsonb("product_ids").$type<number[]>().notNull().default([]),
  categoryIds: jsonb("category_ids").$type<number[]>().notNull().default([]),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// ── Orders, payments, refunds ─────────────────────────────────────────────────

export const paymentStatus = pgEnum("order_payment_status", ["pending", "paid", "failed", "expired", "partially_refunded", "refunded"]);
export const fulfilmentStatus = pgEnum("fulfilment_status", ["new", "processing", "ready", "shipped", "delivered", "cancelled"]);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    number: text("number").notNull().unique(),
    /** Random secret for the customer's order-status link (never guessable from the number). */
    accessToken: text("access_token").notNull(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    shippingAddress: jsonb("shipping_address").$type<Address>().notNull(),
    shippingRateId: integer("shipping_rate_id").references(() => shippingRates.id, { onDelete: "set null" }),
    pickupPointId: integer("pickup_point_id").references(() => pickupPoints.id, { onDelete: "set null" }),
    deliveryMethod: text("delivery_method").notNull(),
    deliveryEstimate: text("delivery_estimate"),
    currency: text("currency").notNull(),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull(),
    couponId: integer("coupon_id").references(() => coupons.id, { onDelete: "set null" }),
    couponCode: text("coupon_code"),
    paymentStatus: paymentStatus("payment_status").notNull().default("pending"),
    fulfilmentStatus: fulfilmentStatus("fulfilment_status").notNull().default("new"),
    /** Unpaid orders hold stock until this time; then the reservation is released. */
    reservedUntil: timestamp("reserved_until", { withTimezone: true }),
    /** Reservation state: held → committed (paid, stock deducted) or released (expired/failed/cancelled). */
    stockState: text("stock_state").notNull().default("held"),
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    customerNote: text("customer_note"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_created_idx").on(t.createdAt),
    index("orders_customer_idx").on(t.customerId),
    index("orders_payment_idx").on(t.paymentStatus),
    index("orders_fulfilment_idx").on(t.fulfilmentStatus),
    check("orders_total_nonneg", sql`${t.total} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    variantTitle: text("variant_title"),
    sku: text("sku"),
    imageUrl: text("image_url"),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId), check("order_items_qty_pos", sql`${t.quantity} > 0`)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    message: text("message").notNull(),
    adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

export const paymentState = pgEnum("payment_state", ["pending", "successful", "failed", "cancelled"]);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** flutterwave | sandbox (development only) | manual (authorised reconciliation) */
    provider: text("provider").notNull(),
    environment: text("environment").notNull(), // test | live
    txRef: text("tx_ref").notNull().unique(),
    providerTransactionId: text("provider_transaction_id").unique(),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    /** Amount the provider reports as charged (pence), once verified. */
    amountCharged: integer("amount_charged"),
    status: paymentState("status").notNull().default("pending"),
    method: text("method"),
    failureReason: text("failure_reason"),
    /** Set when the provider's record disagrees with ours (amount, currency, reference). */
    discrepancy: text("discrepancy"),
    /** Sanitised provider response (no card numbers or secrets). */
    providerData: jsonb("provider_data"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    recordedBy: integer("recorded_by").references(() => admins.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("payments_order_idx").on(t.orderId), index("payments_status_idx").on(t.status, t.createdAt)],
);

export const refunds = pgTable(
  "refunds",
  {
    id: serial("id").primaryKey(),
    paymentId: integer("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("pending"), // pending | completed | failed
    providerRefundId: text("provider_refund_id"),
    providerData: jsonb("provider_data"),
    restock: boolean("restock").notNull().default(false),
    adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("refunds_order_idx").on(t.orderId), check("refunds_amount_pos", sql`${t.amount} > 0`)],
);

/** Every webhook delivery is stored once (unique key) so duplicates are ignored safely. */
export const webhookEvents = pgTable("webhook_events", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(),
  dedupeKey: text("dedupe_key").notNull().unique(),
  payload: jsonb("payload").notNull(),
  result: text("result"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
});

export const couponRedemptions = pgTable(
  "coupon_redemptions",
  {
    id: serial("id").primaryKey(),
    couponId: integer("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    orderId: integer("order_id")
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: "cascade" }),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    discount: integer("discount").notNull(),
    /** reserved (order unpaid) · used (order paid) · released (order expired/failed/cancelled) */
    status: text("status").notNull().default("reserved"),
    createdAt: createdAt(),
  },
  (t) => [index("coupon_redemptions_coupon_idx").on(t.couponId), index("coupon_redemptions_email_idx").on(t.email)],
);

// ── Reviews ───────────────────────────────────────────────────────────────────

export const reviewStatus = pgEnum("review_status", ["pending", "approved", "rejected"]);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    rating: integer("rating").notNull(),
    title: text("title").notNull().default(""),
    body: text("body").notNull(),
    status: reviewStatus("status").notNull().default("pending"),
    /** True when the email has a paid order containing this product. */
    verifiedPurchase: boolean("verified_purchase").notNull().default(false),
    moderatedBy: integer("moderated_by").references(() => admins.id, { onDelete: "set null" }),
    moderatedAt: timestamp("moderated_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("reviews_product_idx").on(t.productId, t.status), check("reviews_rating_range", sql`${t.rating} between 1 and 5`)],
);

// ── Content, settings, email ──────────────────────────────────────────────────

/** Editable website content. `draft` is what the editor saves; `published` is what the site shows. */
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  draft: jsonb("draft").notNull(),
  published: jsonb("published"),
  updatedBy: integer("updated_by").references(() => admins.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

export const emailTemplates = pgTable("email_templates", {
  key: text("key").primaryKey(),
  subject: text("subject").notNull(),
  heading: text("heading").notNull(),
  body: text("body").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: updatedAt(),
});

export const emailLog = pgTable(
  "email_log",
  {
    id: serial("id").primaryKey(),
    template: text("template").notNull(),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    /** sent · failed · not_configured (no email service set up: nothing was sent) */
    status: text("status").notNull(),
    providerId: text("provider_id"),
    error: text("error"),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("email_log_created_idx").on(t.createdAt), index("email_log_order_idx").on(t.orderId)],
);

const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (v) => Buffer.from(v),
});

/** Uploaded images (products, categories, logo, website content), served from /media/<id>.<ext>. */
export const media = pgTable("media", {
  id: text("id").primaryKey(),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  width: integer("width"),
  height: integer("height"),
  bytes: integer("bytes").notNull(),
  originalName: text("original_name"),
  createdAt: createdAt(),
});
