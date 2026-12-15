import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";
import { updateProductAction } from "@/actions/product";
import { ProductForm } from "@/components/product-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ storeId: string; productId: string }>;
}) {
  const { storeId, productId } = await params;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  await requireStoreMember(storeId, "EMPLOYEE");

  const [store, product, categories] = await Promise.all([
    prisma.store.findUnique({ where: { id: storeId }, select: { id: true, name: true } }),
    prisma.product.findUnique({
      where: { id: productId },
      include: { inventory: true, images: { orderBy: { position: "asc" } } },
    }),
    prisma.category.findMany({ where: { storeId: null }, orderBy: [{ position: "asc" }, { name: "asc" }] }),
  ]);
  if (!store || !product || product.storeId !== store.id) notFound();

  const action = updateProductAction.bind(null, store.id, product.id);
  const available = product.inventory ? Math.max(0, product.inventory.quantity - product.inventory.reserved) : 0;

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/dashboard">Dashboard</Link> / <Link href={`/dashboard/stores/${store.id}`}>{store.name}</Link> /{" "}
        <Link href={`/dashboard/stores/${store.id}/products`}>Products</Link> / Edit
      </div>
      <div className="page-head">
        <div className="eyebrow">{store.name}</div>
        <h1>Edit product</h1>
        <p>
          {product.title}{" "}
          {available <= 0 ? <span className="muted">(out of stock)</span> : <span className="muted">({available} available)</span>}
        </p>
      </div>

      <ProductForm
        action={action}
        categories={categories}
        storeId={store.id}
        mode="edit"
        initial={{
          title: product.title,
          categoryId: product.categoryId,
          condition: product.condition,
          priceCents: product.priceCents,
          quantity: product.inventory?.quantity ?? 0,
          description: product.description ?? "",
          slug: product.slug,
          status: product.status,
          images: product.images.map((image) => ({
            key: image.key,
            alt: image.alt ?? "",
            url: image.url,
            preview: image.url,
          })),
        }}
      />
    </SiteShell>
  );
}
