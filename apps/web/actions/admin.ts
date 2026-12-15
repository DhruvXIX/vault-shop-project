"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, StoreStatus } from "@vault/db";
import { requirePlatformAdmin } from "@/lib/guards";
import { logAudit } from "@/lib/audit";
import { actionError, type ActionState, isNextRedirect } from "@/lib/action-state";

export async function setStoreStatusAction(storeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const session = await requirePlatformAdmin();
    const status = String(formData.get("status") || "") as StoreStatus;
    if (!["DRAFT", "PENDING_REVIEW", "ACTIVE", "SUSPENDED", "CLOSED"].includes(status)) {
      return actionError("Invalid status.");
    }

    const before = await prisma.store.findUnique({ where: { id: storeId }, select: { status: true, slug: true, name: true } });
    if (!before) return actionError("Store not found.");

    await prisma.store.update({
      where: { id: storeId },
      data: {
        status,
        approvedAt: status === "ACTIVE" ? new Date() : undefined,
        suspendedAt: status === "SUSPENDED" ? new Date() : status === "ACTIVE" ? null : undefined,
        suspendReason: status === "SUSPENDED" ? "Set by admin" : status === "ACTIVE" ? null : undefined,
      },
    });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.status_changed",
      entity: "Store",
      entityId: storeId,
      metadata: { from: before.status, to: status },
    });

    revalidatePath("/admin/stores");
    revalidatePath("/stores");
    revalidatePath(`/stores/${before.slug}`);
    revalidatePath("/browse");
    revalidatePath(`/dashboard/stores/${storeId}`);
    revalidatePath(`/dashboard/stores/${storeId}/settings`);
    redirect("/admin/stores?saved=1");
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    return actionError(e instanceof Error ? e.message : "Could not update store status.");
  }
}