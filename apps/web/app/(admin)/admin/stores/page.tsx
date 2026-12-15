import Link from "next/link";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { requirePlatformAdmin } from "@/lib/guards";
import { AdminStoreStatusForm } from "@/components/admin-store-status-form";

export const dynamic = "force-dynamic";

export default async function AdminStoresPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requirePlatformAdmin();
  const sp = await searchParams;
  const stores = await prisma.store.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { products: true, members: true } },
      members: { where: { role: "OWNER" }, include: { user: { select: { name: true, email: true } } }, take: 1 },
    },
  });

  return (
    <SiteShell>
      <div className="dash-head">
        <div>
          <div className="eyebrow">Admin</div>
          <h1>Store review</h1>
          <p className="meta" style={{ marginTop: 8 }}>Approve stores so they appear on the public storefront.</p>
        </div>
      </div>
      {sp.saved ? <div className="notice">Store status updated.</div> : null}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Store</th><th>Owner</th><th>Products</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {stores.map((store) => {
              const owner = store.members[0]?.user;
              return (
                <tr key={store.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{store.name}</div>
                    <div className="muted">/{store.slug}</div>
                  </td>
                  <td className="muted">{owner ? `${owner.name} (${owner.email})` : "-"}</td>
                  <td>{store._count.products}</td>
                  <td><span className={`pill ${store.status}`}>{store.status.replaceAll("_", " ")}</span></td>
                  <td>
                    <div className="inline">
                      <AdminStoreStatusForm storeId={store.id} currentStatus={store.status} storeName={store.name} />
                      <Link className="link" href={`/dashboard/stores/${store.id}`}>Open</Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SiteShell>
  );
}