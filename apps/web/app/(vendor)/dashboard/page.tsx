import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession, getUserStores } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function DashboardHome() {
  const session = await getSession();
  if (!session?.user) redirect("/sign-in?next=/dashboard");
  const memberships = await getUserStores(session.user.id);

  return (
    <SiteShell>
      <div className="dash-head">
        <div>
          <div className="eyebrow">Seller dashboard</div>
          <h1>Your stores</h1>
          <p className="meta" style={{ marginTop: 8 }}>Manage listings, stock and pickup orders. Money features unlock in later phases.</p>
        </div>
        <Link className="btn primary" href="/dashboard/stores/new">Create a store</Link>
      </div>

      {memberships.length === 0 ? (
        <div className="empty" style={{ marginTop: 24 }}>
          <strong>No stores yet.</strong> Create your first store to start listing physical media for pickup.
        </div>
      ) : (
        <div className="store-list">
          {memberships.map((m) => (
            <div key={m.id} className="store-row">
              <div>
                <div className="inline" style={{ marginBottom: 6 }}>
                  <h3>{m.store.name}</h3>
                  <span className={`pill ${m.store.status}`}>{m.store.status.replaceAll("_", " ")}</span>
                  <span className="pill">{m.role}</span>
                </div>
                <div className="muted" style={{ fontSize: 14 }}>
                  /{m.store.slug} - {m.store._count.products} products - {m.store._count.subOrders} orders
                </div>
              </div>
              <div className="inline">
                <Link className="btn secondary" href={`/dashboard/stores/${m.store.id}`}>Overview</Link>
                <Link className="btn primary" href={`/dashboard/stores/${m.store.id}/products`}>Products</Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="notice">
        Signed in as <strong>{session.user.email}</strong>. Phase 2 gives you store creation, roles and product management.
        Checkout, payments and payouts come next.
      </div>
    </SiteShell>
  );
}


