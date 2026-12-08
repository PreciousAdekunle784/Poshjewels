import "server-only";
import { and, eq, gte, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { schema } from "@/db";
import { FULFIL_LABEL, PAYMENT_LABEL } from "@/components/admin/ui";

/** Order list filters from URL parameters (shared by the orders page and the CSV export). */
export function orderFilters(sp: Record<string, string | undefined>) {
  const conds: SQL[] = [];
  if (sp.q) conds.push(or(ilike(schema.orders.number, `%${sp.q}%`), ilike(schema.orders.name, `%${sp.q}%`), ilike(schema.orders.email, `%${sp.q}%`), ilike(schema.orders.phone, `%${sp.q}%`))!);
  if (sp.payment && sp.payment in PAYMENT_LABEL) conds.push(eq(schema.orders.paymentStatus, sp.payment as "paid"));
  if (sp.fulfilment === "open") conds.push(inArray(schema.orders.fulfilmentStatus, ["new", "processing", "ready"]), inArray(schema.orders.paymentStatus, ["paid", "partially_refunded"]));
  else if (sp.fulfilment && sp.fulfilment in FULFIL_LABEL) conds.push(eq(schema.orders.fulfilmentStatus, sp.fulfilment as "new"));
  if (sp.from) conds.push(gte(schema.orders.createdAt, new Date(sp.from + "T00:00:00Z")));
  if (sp.to) conds.push(lt(schema.orders.createdAt, new Date(new Date(sp.to + "T00:00:00Z").getTime() + 86400000)));
  if (sp.unpaid !== "1" && !sp.payment && !sp.q) conds.push(sql`not (${schema.orders.paymentStatus} in ('expired','failed') and ${schema.orders.fulfilmentStatus} = 'new')`);
  return conds.length ? and(...conds) : undefined;
}

