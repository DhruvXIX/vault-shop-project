import { NextResponse } from "next/server";
import { prisma } from "@vault/db";
import { getSession } from "@/lib/guards";
import { isR2Configured, presignProductImageUpload, r2PublicUrl } from "@/lib/r2";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as
    | { storeId?: unknown; contentType?: unknown }
    | null;
  const storeId = typeof body?.storeId === "string" ? body.storeId : "";
  const contentType = typeof body?.contentType === "string" ? body.contentType : "";

  if (!storeId) return NextResponse.json({ error: "storeId is required." }, { status: 400 });

  const member = await prisma.storeMember.findUnique({
    where: { storeId_userId: { storeId, userId: session.user.id } },
    select: { id: true },
  });
  if (!member) return NextResponse.json({ error: "You are not a member of this store." }, { status: 403 });

  const extension = ALLOWED_TYPES[contentType];
  if (!extension) {
    return NextResponse.json({ error: "Only JPG, PNG, WebP or AVIF images are allowed." }, { status: 415 });
  }
  if (!isR2Configured()) {
    return NextResponse.json({ error: "Image uploads are not configured yet. Add your R2 keys or paste an image URL." }, { status: 503 });
  }

  const key = `stores/${storeId}/products/${crypto.randomUUID()}.${extension}`;
  const uploadUrl = await presignProductImageUpload({ key, contentType });

  return NextResponse.json({
    uploadUrl,
    key,
    publicUrl: r2PublicUrl(key),
    contentType,
  });
}
