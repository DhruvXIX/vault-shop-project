"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma, StoreRole, StoreStatus } from "@vault/db";
import { requireStoreMember, requireStoreOwner, requireUser } from "@/lib/guards";
import { encryptString } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";
import { generateRandomString } from "better-auth/crypto";
import { actionError, type ActionState, isNextRedirect } from "@/lib/action-state";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

function str(formData: FormData, key: string, max = 500) {
  const v = String(formData.get(key) ?? "").trim();
  return v ? v.slice(0, max) : "";
}

function opt(formData: FormData, key: string, max = 500) {
  const v = str(formData, key, max);
  return v || null;
}

function parseOpeningHours(formData: FormData) {
  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
  const out: Record<string, { open: string; close: string }[]> = {};
  for (const day of days) {
    const enabled = formData.get(`${day}_enabled`) === "on";
    const open = str(formData, `${day}_open`, 5);
    const close = str(formData, `${day}_close`, 5);
    if (enabled && open && close) out[day] = [{ open, close }];
    else out[day] = [];
  }
  return out;
}

function errMessage(e: unknown, fallback: string) {
  if (isNextRedirect(e)) throw e;
  if (e && typeof e === "object" && "message" in e && typeof (e as any).message === "string") return (e as any).message as string;
  return fallback;
}

export async function createStoreAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const session = await requireUser();
    const name = str(formData, "name", 80);
    const rawSlug = str(formData, "slug", 60) || name;
    const slug = slugify(rawSlug);
    const tagline = opt(formData, "tagline", 120);
    const description = opt(formData, "description", 2000);
    const pickupCity = opt(formData, "pickupCity", 80);
    const pickupProvince = opt(formData, "pickupProvince", 80);

    if (!name || name.length < 2) return actionError("Store name is required.", { name: "Store name is required." });
    if (!slug || slug.length < 2) return actionError("A valid slug is required.", { slug: "Use letters/numbers (e.g. blu-ray-bunker)." });

    const existing = await prisma.store.findUnique({ where: { slug }, select: { id: true } });
    if (existing) return actionError("That slug is already taken.", { slug: "That slug is already taken." });

    const store = await prisma.store.create({
      data: {
        name,
        slug,
        tagline,
        description,
        pickupCity,
        pickupProvince,
        members: { create: { userId: session.user.id, role: StoreRole.OWNER } },
      },
    });

    await logAudit({
      actorId: session.user.id,
      storeId: store.id,
      action: "store.created",
      entity: "Store",
      entityId: store.id,
      metadata: { slug, name },
    });

    revalidatePath("/dashboard");
    redirect(`/dashboard/stores/${store.id}/settings?created=1`);
  } catch (e) {
    return actionError(errMessage(e, "Could not create store. Please try again."));
  }
}

export async function updateStoreProfileAction(storeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreOwner(storeId);
    const name = str(formData, "name", 80);
    const slug = slugify(str(formData, "slug", 60) || name);
    if (!name || !slug) return actionError("Name and slug are required.");

    const existing = await prisma.store.findFirst({ where: { slug, NOT: { id: storeId } }, select: { id: true } });
    if (existing) return actionError("That slug is already taken.", { slug: "That slug is already taken." });

    const before = await prisma.store.findUnique({ where: { id: storeId }, select: { name: true, slug: true, status: true } });
    await prisma.store.update({
      where: { id: storeId },
      data: {
        name,
        slug,
        tagline: opt(formData, "tagline", 120),
        description: opt(formData, "description", 4000),
        pickupLine1: opt(formData, "pickupLine1", 160),
        pickupLine2: opt(formData, "pickupLine2", 160),
        pickupSuburb: opt(formData, "pickupSuburb", 80),
        pickupCity: opt(formData, "pickupCity", 80),
        pickupProvince: opt(formData, "pickupProvince", 80),
        pickupPostalCode: opt(formData, "pickupPostalCode", 20),
        pickupInstructions: opt(formData, "pickupInstructions", 1000),
        openingHours: parseOpeningHours(formData),
      },
    });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.profile_updated",
      entity: "Store",
      entityId: storeId,
      metadata: { before, after: { name, slug } },
    });

    revalidatePath(`/dashboard/stores/${storeId}/settings`);
    revalidatePath(`/dashboard/stores/${storeId}`);
    revalidatePath("/stores");
    revalidatePath(`/stores/${slug}`);
    redirect(`/dashboard/stores/${storeId}/settings?saved=profile`);
  } catch (e) {
    return actionError(errMessage(e, "Could not save store profile."));
  }
}

export async function upsertStoreBankAction(storeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreOwner(storeId);
    const bankName = str(formData, "bankName", 80);
    const bankCode = str(formData, "bankCode", 20);
    const accountName = str(formData, "accountName", 120);
    const accountNumber = str(formData, "accountNumber", 40).replace(/\s+/g, "");
    if (!bankName || !bankCode || !accountName || !accountNumber) {
      return actionError("All bank fields are required.");
    }
    if (accountNumber.length < 6) return actionError("Account number looks too short.", { accountNumber: "Enter a valid account number." });

    const encrypted = encryptString(accountNumber);
    const last4 = accountNumber.slice(-4);

    await prisma.storeBankAccount.upsert({
      where: { storeId },
      update: { bankName, bankCode, accountName, accountLast4: last4, accountNumberCipher: encrypted },
      create: { storeId, bankName, bankCode, accountName, accountLast4: last4, accountNumberCipher: encrypted },
    });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.bank_updated",
      entity: "StoreBankAccount",
      entityId: storeId,
      metadata: { bankName, bankCode, accountName, accountLast4: last4 },
    });

    revalidatePath(`/dashboard/stores/${storeId}/settings`);
    redirect(`/dashboard/stores/${storeId}/settings?saved=bank`);
  } catch (e) {
    return actionError(errMessage(e, "Could not save bank details. Check ENCRYPTION_KEY is configured."));
  }
}

export async function submitStoreForReviewAction(storeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session, member } = await requireStoreOwner(storeId);
    if (formData.get("terms") !== "on") {
      return actionError("Please accept the vendor terms, pickup policy and refund policy before submitting.");
    }
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: { bankAccount: true },
    });
    if (!store) return actionError("Store not found.");
    if (!store.pickupCity || !store.pickupProvince || !store.pickupLine1) {
      return actionError("Pickup address is required before submitting for review.");
    }
    if (!store.bankAccount) {
      return actionError("Bank details are required before submitting for review.");
    }

    await prisma.store.update({ where: { id: storeId }, data: { status: StoreStatus.PENDING_REVIEW } });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.submitted_for_review",
      entity: "Store",
      entityId: storeId,
      metadata: { previousStatus: store.status, byRole: member.role, termsAcceptedAt: new Date().toISOString() },
    });

    revalidatePath(`/dashboard/stores/${storeId}`);
    revalidatePath(`/dashboard/stores/${storeId}/settings`);
    redirect(`/dashboard/stores/${storeId}/settings?saved=submitted`);
  } catch (e) {
    return actionError(errMessage(e, "Could not submit store for review."));
  }
}

export async function activateStoreForTestingAction(storeId: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    const { session, member } = await requireStoreOwner(storeId);
    const store = await prisma.store.findUnique({ where: { id: storeId }, select: { status: true, slug: true } });
    if (!store) return actionError("Store not found.");

    await prisma.store.update({ where: { id: storeId }, data: { status: StoreStatus.ACTIVE, approvedAt: new Date() } });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.activated_for_testing",
      entity: "Store",
      entityId: storeId,
      metadata: { previousStatus: store.status, byRole: member.role },
    });

    revalidatePath(`/dashboard/stores/${storeId}`);
    revalidatePath(`/dashboard/stores/${storeId}/settings`);
    revalidatePath("/stores");
    revalidatePath("/browse");
    revalidatePath(`/stores/${store.slug}`);
    redirect(`/dashboard/stores/${storeId}/settings?saved=activated`);
  } catch (e) {
    return actionError(errMessage(e, "Could not activate store."));
  }
}

export async function addStoreMemberAction(storeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreOwner(storeId);
    const email = str(formData, "email", 200).toLowerCase();
    const role = str(formData, "role", 20) as StoreRole;
    if (!email || !email.includes("@")) return actionError("A valid email is required.", { email: "Enter a valid email address." });
    if (!["OWNER", "MANAGER", "EMPLOYEE"].includes(role)) return actionError("Invalid role.", { role: "Select a valid role." });

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const existingMember = await prisma.storeMember.findUnique({
        where: { storeId_userId: { storeId, userId: existingUser.id } },
      });
      if (existingMember) return actionError("That user is already a member of this store.");
      await prisma.storeMember.create({ data: { storeId, userId: existingUser.id, role } });
      await logAudit({
        actorId: session.user.id,
        storeId,
        action: "store.member_added",
        entity: "StoreMember",
        entityId: existingUser.id,
        metadata: { email, role, mode: "direct" },
      });
      revalidatePath(`/dashboard/stores/${storeId}/staff`);
      redirect(`/dashboard/stores/${storeId}/staff?saved=member`);
    }

    const token = generateRandomString(32, "a-z", "A-Z", "0-9");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const existingInvite = await prisma.storeInvitation.findFirst({ where: { storeId, email } });
    if (existingInvite) {
      await prisma.storeInvitation.update({
        where: { id: existingInvite.id },
        data: { role, token, expiresAt, invitedById: session.user.id, acceptedAt: null },
      });
    } else {
      await prisma.storeInvitation.create({
        data: { storeId, email, role, token, expiresAt, invitedById: session.user.id },
      });
    }

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.member_invited",
      entity: "StoreInvitation",
      entityId: email,
      metadata: { email, role, expiresAt: expiresAt.toISOString() },
    });

    revalidatePath(`/dashboard/stores/${storeId}/staff`);
    redirect(`/dashboard/stores/${storeId}/staff?saved=member`);
  } catch (e) {
    return actionError(errMessage(e, "Could not add member."));
  }
}

export async function updateMemberRoleAction(storeId: string, memberId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreOwner(storeId);
    const role = str(formData, "role", 20) as StoreRole;
    if (!["OWNER", "MANAGER", "EMPLOYEE"].includes(role)) return actionError("Invalid role.");

    const target = await prisma.storeMember.findUnique({ where: { id: memberId } });
    if (!target || target.storeId !== storeId) return actionError("Member not found.");
    if (target.role === "OWNER" && role !== "OWNER") {
      const ownerCount = await prisma.storeMember.count({ where: { storeId, role: "OWNER" } });
      if (ownerCount <= 1) return actionError("A store must have at least one owner.");
    }

    await prisma.storeMember.update({ where: { id: memberId }, data: { role } });
    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.member_role_updated",
      entity: "StoreMember",
      entityId: memberId,
      metadata: { from: target.role, to: role, userId: target.userId },
    });
    revalidatePath(`/dashboard/stores/${storeId}/staff`);
    redirect(`/dashboard/stores/${storeId}/staff?saved=role`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    return actionError(errMessage(e, "Could not update role."));
  }
}

export async function removeStoreMemberAction(storeId: string, memberId: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreOwner(storeId);
    const target = await prisma.storeMember.findUnique({ where: { id: memberId } });
    if (!target || target.storeId !== storeId) return actionError("Member not found.");
    if (target.role === "OWNER") {
      const ownerCount = await prisma.storeMember.count({ where: { storeId, role: "OWNER" } });
      if (ownerCount <= 1) return actionError("A store must have at least one owner.");
    }
    await prisma.storeMember.delete({ where: { id: memberId } });
    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.member_removed",
      entity: "StoreMember",
      entityId: memberId,
      metadata: { removedUserId: target.userId, role: target.role },
    });
    revalidatePath(`/dashboard/stores/${storeId}/staff`);
    redirect(`/dashboard/stores/${storeId}/staff?saved=removed`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    return actionError(errMessage(e, "Could not remove member."));
  }
}

export async function revokeInvitationAction(storeId: string, invitationId: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreOwner(storeId);
    const invite = await prisma.storeInvitation.findUnique({ where: { id: invitationId } });
    if (!invite || invite.storeId !== storeId) return actionError("Invitation not found.");
    await prisma.storeInvitation.delete({ where: { id: invitationId } });
    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "store.invitation_revoked",
      entity: "StoreInvitation",
      entityId: invitationId,
      metadata: { email: invite.email, role: invite.role },
    });
    revalidatePath(`/dashboard/stores/${storeId}/staff`);
    redirect(`/dashboard/stores/${storeId}/staff?saved=revoked`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    return actionError(errMessage(e, "Could not revoke invitation."));
  }
}

export async function acceptInvitationAction(token: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    const session = await requireUser(`/invite/${token}`);
    const invite = await prisma.storeInvitation.findUnique({ where: { token }, include: { store: true } });
    if (!invite) return actionError("Invitation not found.");
    if (invite.acceptedAt) redirect(`/dashboard/stores/${invite.storeId}?invite=already`);
    if (invite.expiresAt < new Date()) return actionError("This invitation has expired.");
    const email = session.user.email?.toLowerCase();
    if (!email || email !== invite.email.toLowerCase()) {
      return actionError("This invitation was sent to a different email address.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.storeMember.upsert({
        where: { storeId_userId: { storeId: invite.storeId, userId: session.user.id } },
        update: { role: invite.role },
        create: { storeId: invite.storeId, userId: session.user.id, role: invite.role },
      });
      await tx.storeInvitation.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });
      await tx.auditLog.create({
        data: {
          actorId: session.user.id,
          storeId: invite.storeId,
          action: "store.invitation_accepted",
          entity: "StoreInvitation",
          entityId: invite.id,
          metadata: { email: invite.email, role: invite.role },
        },
      });
    });

    revalidatePath(`/dashboard/stores/${invite.storeId}`);
    redirect(`/dashboard/stores/${invite.storeId}?invite=accepted`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    return actionError(errMessage(e, "Could not accept invitation."));
  }
}

export async function assertCanManageStore(storeId: string) {
  await requireStoreMember(storeId, "MANAGER");
}