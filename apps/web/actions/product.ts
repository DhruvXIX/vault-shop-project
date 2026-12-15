"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma, ProductCondition, ProductStatus } from "@vault/db";
import { requireStoreMember } from "@/lib/guards";
import { logAudit } from "@/lib/audit";
import { r2PublicUrl } from "@/lib/r2";
import { actionError, type ActionState, isNextRedirect } from "@/lib/action-state";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

function centsFromRand(value: FormDataEntryValue | null) {
  const n = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

type ImageInput = { key: string; url: string; alt: string | null; position: number };

function isHttpUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Reads the uploader's hidden payload plus an optional external URL field. */
function parseImages(formData: FormData): ImageInput[] {
  const out: ImageInput[] = [];
  const raw = String(formData.get("images") ?? "");
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr.slice(0, 8)) {
          if (!item || typeof item.key !== "string" || !item.key) continue;
          const key = item.key.slice(0, 500);
          const provided = typeof item.url === "string" && isHttpUrl(item.url) ? item.url : null;
          out.push({
            key,
            url: provided ?? r2PublicUrl(key) ?? "",
            alt: typeof item.alt === "string" ? item.alt.slice(0, 200) : null,
            position: out.length,
          });
        }
      }
    } catch {
      // Ignore malformed image payloads; the rest of the form still saves.
    }
  }

  const external = String(formData.get("imageUrl") ?? "").trim();
  if (external && out.length < 8 && isHttpUrl(external)) {
    out.push({
      key: `external/${slugify(external).slice(0, 60) || "image"}`,
      url: external.slice(0, 1000),
      alt: null,
      position: out.length,
    });
  }
  return out;
}

function errMessage(e: unknown, fallback: string) {
  if (isNextRedirect(e)) throw e;
  if (e && typeof e === "object" && "message" in e && typeof (e as any).message === "string") return (e as any).message as string;
  return fallback;
}

async function revalidateStorefront(storeId: string, productSlug?: string) {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { slug: true } });
  revalidatePath("/browse");
  revalidatePath("/");
  if (store?.slug) {
    revalidatePath(`/stores/${store.slug}`);
    if (productSlug) revalidatePath(`/stores/${store.slug}/${productSlug}`);
  }
}

export async function createProductAction(storeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreMember(storeId, "EMPLOYEE");
    const title = String(formData.get("title") || "").trim();
    const categoryId = String(formData.get("categoryId") || "");
    const condition = String(formData.get("condition") || "GOOD") as ProductCondition;
    const description = String(formData.get("description") || "").trim() || null;
    const priceCents = centsFromRand(formData.get("priceRand"));
    const quantity = Math.max(0, Math.floor(Number(formData.get("quantity") || 0)));
    const images = parseImages(formData);
    const status = String(formData.get("status") || "ACTIVE") as ProductStatus;
    const slug = slugify(String(formData.get("slug") || title));

    const fieldErrors: Record<string, string> = {};
    if (!title) fieldErrors.title = "Title is required.";
    if (!categoryId) fieldErrors.categoryId = "Category is required.";
    if (priceCents <= 0) fieldErrors.priceRand = "Price must be greater than zero.";
    if (!slug) fieldErrors.slug = "Slug is required.";
    if (Object.keys(fieldErrors).length) return actionError("Please fix the highlighted fields.", fieldErrors);

    const existing = await prisma.product.findUnique({ where: { storeId_slug: { storeId, slug } }, select: { id: true } });
    if (existing) return actionError("A product with this slug already exists in this store.", { slug: "This slug is already used by another product." });

    const product = await prisma.product.create({
      data: {
        storeId,
        categoryId,
        title,
        slug,
        description,
        condition,
        priceCents,
        status,
        inventory: { create: { quantity, reserved: 0, lowStockThreshold: 1 } },
        images: images.length ? { create: images } : undefined,
      },
      select: { id: true, slug: true },
    });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "product.created",
      entity: "Product",
      entityId: product.id,
      metadata: { title, slug, status, priceCents, quantity },
    });

    revalidatePath(`/dashboard/stores/${storeId}/products`);
    revalidatePath(`/dashboard/stores/${storeId}`);
    await revalidateStorefront(storeId, product.slug);
    redirect(`/dashboard/stores/${storeId}/products?saved=created`);
  } catch (e) {
    return actionError(errMessage(e, "Could not create product."));
  }
}

export async function updateProductAction(storeId: string, productId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { session } = await requireStoreMember(storeId, "EMPLOYEE");
    const title = String(formData.get("title") || "").trim();
    const categoryId = String(formData.get("categoryId") || "");
    const condition = String(formData.get("condition") || "GOOD") as ProductCondition;
    const description = String(formData.get("description") || "").trim() || null;
    const priceCents = centsFromRand(formData.get("priceRand"));
    const quantity = Math.max(0, Math.floor(Number(formData.get("quantity") || 0)));
    const images = parseImages(formData);
    const status = String(formData.get("status") || "ACTIVE") as ProductStatus;
    const slug = slugify(String(formData.get("slug") || title));

    const fieldErrors: Record<string, string> = {};
    if (!title) fieldErrors.title = "Title is required.";
    if (!categoryId) fieldErrors.categoryId = "Category is required.";
    if (priceCents <= 0) fieldErrors.priceRand = "Price must be greater than zero.";
    if (!slug) fieldErrors.slug = "Slug is required.";
    if (Object.keys(fieldErrors).length) return actionError("Please fix the highlighted fields.", fieldErrors);

    const before = await prisma.product.findUnique({
      where: { id: productId, storeId },
      select: { title: true, slug: true, status: true, priceCents: true, inventory: { select: { quantity: true } } },
    });
    if (!before) return actionError("Product not found.");

    const slugConflict = await prisma.product.findFirst({ where: { storeId, slug, NOT: { id: productId } }, select: { id: true } });
    if (slugConflict) return actionError("A product with this slug already exists in this store.", { slug: "This slug is already used by another product." });

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          title,
          slug,
          categoryId,
          condition,
          description,
          priceCents,
          status,
          archivedAt: status === "ARCHIVED" ? new Date() : null,
        },
      });
      await tx.inventory.upsert({
        where: { productId },
        update: { quantity },
        create: { productId, quantity, reserved: 0, lowStockThreshold: 1 },
      });
      if (formData.has("images") || formData.get("imageUrl")) {
        await tx.productImage.deleteMany({ where: { productId } });
        if (images.length) {
          await tx.productImage.createMany({ data: images.map((image) => ({ productId, ...image })) });
        }
      }
    });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: "product.updated",
      entity: "Product",
      entityId: productId,
      metadata: {
        before: { title: before.title, slug: before.slug, status: before.status, priceCents: before.priceCents, quantity: before.inventory?.quantity ?? 0 },
        after: { title, slug, status, priceCents, quantity },
      },
    });

    revalidatePath(`/dashboard/stores/${storeId}/products`);
    revalidatePath(`/dashboard/stores/${storeId}/products/${productId}`);
    revalidatePath(`/dashboard/stores/${storeId}`);
    await revalidateStorefront(storeId, before.slug);
    if (before.slug !== slug) await revalidateStorefront(storeId, slug);
    redirect(`/dashboard/stores/${storeId}/products?saved=updated`);
  } catch (e) {
    return actionError(errMessage(e, "Could not update product."));
  }
}

async function setProductArchived(storeId: string, productId: string, archived: boolean) {
  try {
    const { session } = await requireStoreMember(storeId, "EMPLOYEE");
    const product = await prisma.product.findUnique({
      where: { id: productId, storeId },
      select: { title: true, slug: true, status: true },
    });
    if (!product) throw new Error("Product not found.");

    await prisma.product.update({
      where: { id: productId },
      data: archived
        ? { status: ProductStatus.ARCHIVED, archivedAt: new Date() }
        : { status: ProductStatus.DRAFT, archivedAt: null },
    });

    await logAudit({
      actorId: session.user.id,
      storeId,
      action: archived ? "product.archived" : "product.restored",
      entity: "Product",
      entityId: productId,
      metadata: { title: product.title, slug: product.slug, previousStatus: product.status },
    });

    revalidatePath(`/dashboard/stores/${storeId}/products`);
    revalidatePath(`/dashboard/stores/${storeId}/products/${productId}`);
    revalidatePath(`/dashboard/stores/${storeId}`);
    await revalidateStorefront(storeId, product.slug);
    redirect(`/dashboard/stores/${storeId}/products?saved=${archived ? "archived" : "restored"}`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    redirect(`/dashboard/stores/${storeId}/products?error=${encodeURIComponent(errMessage(e, "Could not update product."))}`);
  }
}

export async function archiveProductAction(storeId: string, productId: string) {
  await setProductArchived(storeId, productId, true);
}

export async function restoreProductAction(storeId: string, productId: string) {
  await setProductArchived(storeId, productId, false);
}
