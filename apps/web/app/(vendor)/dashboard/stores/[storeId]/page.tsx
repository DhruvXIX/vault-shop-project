import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { can } from "@vault/shared";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function StoreOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ invite?: string; error?: string }>;
}) {
  const { storeId } = await params;
  const sp = await searchParams;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  const { member } = await requireStoreMember(storeId, "EMPLOYEE");

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: {
      _count: { select: { products: true, subOrders: true, members: true } },
      products: { take: 5, orderBy: { createdAt: "desc" }, select: { id: true, title: true, status: true, priceCents: true } },
    },
  });
  if (!store) notFound();

  const isOwner = member.role === "OWNER";
  const canManageStaff = can(member.role, "store:staff:manage");
  const canViewPayouts = can(member.role, "store:payouts:view");

  return (
    <SiteShell>
      <div className="breadcrumb"><Link href="/dashboard">Dashboard</Link> / {store.name}</div>
      <div className="dash-head">
        <div>
          <div className="inline" style={{ marginBottom: 8 }}>
            <span className={`pill ${store.status}`}>{store.status.replaceAll("_", " ")}</span>
            <span className="pill">{member.role}</span>
          </div>
          <h1>{store.name}</h1>
          <p className="meta" style={{ marginTop: 8 }}>{store.tagline || "No tagline yet."}</p>
        </div>
        <div className="inline">
          <Link className="btn secondary" href={`/stores/${store.slug}`}>View storefront</Link>
          <Link className="btn secondary" href={`/dashboard/stores/${store.id}/settings`}>Settings</Link>
          {canManageStaff ? <Link className="btn secondary" href={`/dashboard/stores/${store.id}/staff`}>Staff</Link> : null}
          {canViewPayouts ? <Link className="btn secondary" href={`/dashboard/stores/${store.id}/payouts`}>Payouts</Link> : null}
          <Link className="btn primary" href={`/dashboard/stores/${store.id}/products/new`}>Add product</Link>
        </div>
      </div>

      {sp.invite === "accepted" ? <div className="notice">Invitation accepted. You now have access to this store.</div> : null}
      {sp.invite === "already" ? <div className="notice">That invitation was already accepted.</div> : null}
      {sp.error === "forbidden" ? <div className="notice">You don&apos;t have permission to access that store action.</div> : null}
      {store.status !== "ACTIVE" ? (
        <div className="notice">
          This store is <strong>{store.status.replaceAll("_", " ")}</strong>, so it won&apos;t show on the public Stores/Browse pages yet.
          {isOwner ? <> Open <Link className="link" href={`/dashboard/stores/${store.id}/settings`}>Settings</Link> to activate it for testing.</> : null}
        </div>
      ) : null}

      <div className="grid" style={{ marginTop: 24 }}>
        <div className="card"><div className="card-body"><div className="meta">Products</div><h3>{store._count.products}</h3></div></div>
        <div className="card"><div className="card-body"><div className="meta">Orders</div><h3>{store._count.subOrders}</h3></div></div>
        <div className="card"><div className="card-body"><div className="meta">Team members</div><h3>{store._count.members}</h3></div></div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Recent products</h2>
          <Link href={`/dashboard/stores/${store.id}/products`}>Manage all</Link>
        </div>
        {store.products.length === 0 ? (
          <div className="empty">No products yet. <Link className="link" href={`/dashboard/stores/${store.id}/products/new`}>Add your first product</Link>.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Title</th><th>Status</th><th>Price</th><th></th></tr></thead>
              <tbody>
                {store.products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td><span className={`pill ${p.status === "ACTIVE" ? "ACTIVE" : "DRAFT"}`}>{p.status}</span></td>
                    <td>R {(p.priceCents / 100).toFixed(2)}</td>
                    <td><Link className="link" href={`/dashboard/stores/${store.id}/products/${p.id}`}>Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SiteShell>
  );
}


