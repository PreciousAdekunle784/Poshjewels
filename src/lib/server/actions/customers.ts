"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";

export type CustState = { error?: string; ok?: string } | undefined;

export async function addCustomerNote(_prev: CustState, form: FormData): Promise<CustState> {
  try {
    const admin = await authorize("customers");
    const customerId = Number(form.get("customerId"));
    const body = String(form.get("body") ?? "").trim().slice(0, 2000);
    if (!body) return { error: "Write a note first." };
    await db.insert(schema.customerNotes).values({ customerId, adminId: admin.id, body });
    await audit(admin.id, "customer.note", `Added a note to customer #${customerId}`, { type: "customer", id: customerId });
    revalidatePath(`/admin/customers/${customerId}`);
    return { ok: "Note saved." };
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : "Couldn't save the note." };
  }
}

export async function setCustomerStatus(_prev: CustState, form: FormData): Promise<CustState> {
  try {
    const admin = await authorize("customers");
    const customerId = Number(form.get("customerId"));
    const status = form.get("status") === "blocked" ? "blocked" : "active";
    await db.update(schema.customers).set({ status, updatedAt: new Date() }).where(eq(schema.customers.id, customerId));
    await audit(admin.id, "customer.status", `Customer #${customerId} set to ${status}`, { type: "customer", id: customerId });
    revalidatePath(`/admin/customers/${customerId}`);
    return { ok: status === "blocked" ? "Customer blocked from checking out online." : "Customer can check out again." };
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : "Couldn't update the customer." };
  }
}
