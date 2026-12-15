import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";
import { createProductAction } from "@/actions/product";
import { ProductForm } from "@/components/product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  await requireStoreMember(storeId, "EMPLOYEE");

  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true, name: true } });
  if (!store) notFound();
  const categories = await prisma.category.findMany({ where: { storeId: null }, orderBy: [{ position: "asc" }, { name: "asc" }] });

  const action = createProductAction.bind(null, store.id);

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/dashboard">Dashboard</Link> / <Link href={`/dashboard/stores/${store.id}`}>{store.name}</Link> /{" "}
        <Link href={`/dashboard/stores/${store.id}/products`}>Products</Link> / New
      </div>
      <div className="page-head">
        <div className="eyebrow">{store.name}</div>
        <h1>Add a product</h1>
        <p>List a physical item for pickup. Price is in rand (ZAR).</p>
      </div>

      <ProductForm action={action} categories={categories} storeId={store.id} mode="create" />
    </SiteShell>
  );
}

