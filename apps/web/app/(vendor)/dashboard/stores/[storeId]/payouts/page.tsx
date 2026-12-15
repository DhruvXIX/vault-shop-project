import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { minimumRoleFor } from "@vault/shared";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function StorePayoutsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  // Owner-only (employees/managers must not access payouts).
  const { member } = await requireStoreMember(storeId, minimumRoleFor("store:payouts:view"));

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, name: true, status: true, commissionBps: true, minCommissionCents: true },
  });
  if (!store) notFound();

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/dashboard">Dashboard</Link> / <Link href={`/dashboard/stores/${store.id}`}>{store.name}</Link> / Payouts
      </div>
      <div className="page-head">
        <div className="eyebrow">Payouts</div>
        <h1>Payouts & commission</h1>
        <p>Balances, statements, and settlement runs are coming in Phase 5. This page is owner-only.</p>
      </div>

      <div className="grid" style={{ marginTop: 8 }}>
        <div className="card"><div className="card-body"><div className="meta">Available balance</div><h3>R 0.00</h3><div className="muted" style={{ marginTop: 6, fontSize: 13 }}>No ledger entries yet.</div></div></div>
        <div className="card"><div className="card-body"><div className="meta">Commission rate</div><h3>{(store.commissionBps / 100).toFixed(2)}%</h3><div className="muted" style={{ marginTop: 6, fontSize: 13 }}>Min commission R {(store.minCommissionCents / 100).toFixed(2)}.</div></div></div>
        <div className="card"><div className="card-body"><div className="meta">Next payout</div><h3>-</h3><div className="muted" style={{ marginTop: 6, fontSize: 13 }}>Settlements not enabled yet.</div></div></div>
      </div>

      <div className="notice">
        Signed in as <strong>{session.user.email}</strong> ({member.role}). When checkout goes live, this will show sales, refunds, fees, and payout statements.
      </div>
    </SiteShell>
  );
}
