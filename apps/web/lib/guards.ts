import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma, type StoreRole } from "@vault/db";
import { hasMinimumRole } from "@vault/shared";
import { auth } from "./auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireUser(next?: string) {
  const session = await getSession();
  if (!session?.user) redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  return session;
}

export async function requireStoreMember(storeId: string, minRole: StoreRole = "EMPLOYEE") {
  const session = await requireUser();
  const member = await prisma.storeMember.findUnique({
    where: { storeId_userId: { storeId, userId: session.user.id } },
    include: { store: { select: { id: true, name: true, slug: true, status: true } } },
  });
  if (!member || !hasMinimumRole(member.role, minRole)) {
    redirect("/dashboard?error=forbidden");
  }
  return { session, member };
}

export async function requireStoreOwner(storeId: string) {
  return requireStoreMember(storeId, "OWNER");
}

export function isPlatformAdmin(email?: string | null) {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}

export async function requirePlatformAdmin() {
  const session = await requireUser();
  if (!isPlatformAdmin(session.user.email)) redirect("/");
  return session;
}

export async function getUserStores(userId: string) {
  return prisma.storeMember.findMany({
    where: { userId },
    include: {
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          _count: { select: { products: true, subOrders: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}
