import "server-only";
import { prisma } from "@vault/db";

export async function logAudit(input: {
  actorId?: string | null;
  storeId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: unknown;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        storeId: input.storeId ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        metadata: input.metadata as any,
      },
    });
  } catch (e) {
    // Audit failure should not break core flows in this phase; log for debugging.
    console.error("audit_log_failed", input.action, e);
  }
}
