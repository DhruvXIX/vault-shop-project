import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";
import { archiveProductAction, restoreProductAction } from "@/actions/product";

export const dynamic = "force-dynamic";

export default async function StoreProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { storeId } = await params;
  const sp = await searchParams;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  await requireStoreMember(storeId, "EMPLOYEE");

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      products: {
        orderBy: { createdAt: "desc" },
        include: { inventory: true, category: { select: { name: true } } },
      },
    },
  });
  if (!store) notFound();

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/dashboard">Dashboard</Link> / <Link href={`/dashboard/stores/${store.id}`}>{store.name}</Link> / Products
      </div>
      <div className="dash-head">
        <div>
          <div className="eyebrow">{store.name}</div>
          <h1>Products</h1>
        </div>
        <Link className="btn primary" href={`/dashboard/stores/${store.id}/products/new`}>Add product</Link>
      </div>
      {sp.saved === "created" ? <div className="notice">Product created.</div> : null}
      {sp.saved === "updated" ? <div className="notice">Product updated.</div> : null}
      {sp.saved === "archived" ? <div className="notice">Product archived. It is hidden from the storefront but kept in your records.</div> : null}
      {sp.saved === "restored" ? <div className="notice">Product restored as a draft. Set it active when it is ready to sell.</div> : null}
      {sp.error ? <div className="form-error" style={{ marginTop: 16 }}>{sp.error}</div> : null}
      {store.status !== "ACTIVE" ? (
        <div className="notice">This store is <strong>{store.status.replaceAll("_", " ")}</strong>. Active products will only appear publicly after the store is activated.</div>
      ) : null}

      {store.products.length === 0 ? (
        <div className="empty" style={{ marginTop: 24 }}>No products yet. Add your first listing.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Title</th><th>Category</th><th>Condition</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {store.products.map((p) => {
                const available = p.inventory ? Math.max(0, p.inventory.quantity - p.inventory.reserved) : 0;
                const publicLive = store.status === "ACTIVE" && p.status === "ACTIVE";
                return (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td className="muted">{p.category.name}</td>
                    <td>{p.condition.replaceAll("_", " ")}</td>
                    <td>R {(p.priceCents / 100).toFixed(2)}</td>
                    <td>{available}</td>
                    <td><span className={`pill ${p.status === "ACTIVE" ? "ACTIVE" : "DRAFT"}`}>{p.status}</span></td>
                    <td>
                      <div className="inline">
                        <Link className="link" href={`/dashboard/stores/${store.id}/products/${p.id}`}>Edit</Link>
                        {publicLive ? <Link className="link" href={`/stores/${store.slug}/${p.slug}`}>View</Link> : null}
                        <form action={p.status === "ARCHIVED" ? restoreProductAction.bind(null, store.id, p.id) : archiveProductAction.bind(null, store.id, p.id)}>
                          <button className="link" type="submit">
                            {p.status === "ARCHIVED" ? "Restore" : "Archive"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SiteShell>
  );
}
