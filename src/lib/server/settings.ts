import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** Store settings, stored as JSON rows in `settings`. Defaults apply until an admin saves a value. */
export const SETTINGS_DEFAULTS = {
  store: {
    name: "POSH JEWELS",
    email: "",
    phone: "",
    address: "",
    currency: "GBP",
    timezone: "Europe/London",
    logoUrl: "/brand/logo-mark.png",
  },
  notifications: {
    /** Where admin alerts go (new paid orders, low stock). Empty = the super admins' emails. */
    adminEmails: [] as string[],
    newOrderAlerts: true,
    lowStockAlerts: true,
  },
  inventory: {
    /** Minutes an unpaid checkout holds stock before it's released. */
    reservationMinutes: 30,
    /** Put stock back when an order is cancelled before dispatch. */
    restockOnCancel: true,
    /** Default for the "return items to stock" box when refunding. */
    restockOnRefund: true,
  },
  payments: {
    /** Flutterwave payment options shown at checkout. */
    methods: ["card", "banktransfer", "ussd", "applepay", "googlepay"] as string[],
  },
};
export type Settings = typeof SETTINGS_DEFAULTS;
export type SettingsKey = keyof Settings;

export async function getSetting<K extends SettingsKey>(key: K): Promise<Settings[K]> {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, key)).limit(1);
  return { ...SETTINGS_DEFAULTS[key], ...((row?.value as Partial<Settings[K]>) ?? {}) };
}

export async function saveSetting<K extends SettingsKey>(key: K, value: Settings[K]) {
  await db
    .insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
}
