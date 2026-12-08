import "server-only";
import { db, schema } from "@/db";
import { requestMeta } from "./request";

/** Records an important administrator action. Never throws (auditing must not break the action). */
export async function audit(adminId: number | null, action: string, summary: string, entity?: { type: string; id: string | number }, details?: unknown) {
  try {
    const { ip } = await requestMeta().catch(() => ({ ip: null }));
    await db.insert(schema.auditLogs).values({ adminId, action, summary, entityType: entity?.type, entityId: entity ? String(entity.id) : null, details: details ?? null, ip });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
