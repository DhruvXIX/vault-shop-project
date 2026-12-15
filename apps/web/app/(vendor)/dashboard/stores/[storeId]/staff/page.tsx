import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";
import { AddMemberForm } from "@/components/add-member-form";
import { MemberRoleForm, RemoveMemberForm, RevokeInviteForm } from "@/components/staff-action-forms";

export const dynamic = "force-dynamic";

export default async function StoreStaffPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { storeId } = await params;
  const sp = await searchParams;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  const { member } = await requireStoreMember(storeId, "OWNER");

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "asc" } },
      invitations: { where: { acceptedAt: null }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!store) notFound();

  const ownerCount = store.members.filter((m) => m.role === "OWNER").length;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/dashboard">Dashboard</Link> / <Link href={`/dashboard/stores/${store.id}`}>{store.name}</Link> / Staff
      </div>
      <div className="dash-head">
        <div>
          <div className="eyebrow">Team</div>
          <h1>Staff & roles</h1>
          <p className="meta" style={{ marginTop: 8 }}>Owners can manage settings and staff. Managers and employees can manage products and orders.</p>
        </div>
        <div className="inline">
          <Link className="btn secondary" href={`/dashboard/stores/${store.id}`}>Overview</Link>
          <Link className="btn secondary" href={`/dashboard/stores/${store.id}/settings`}>Settings</Link>
        </div>
      </div>

      {sp.saved === "member" ? <div className="notice">Member added or invitation created.</div> : null}
      {sp.saved === "role" ? <div className="notice">Role updated.</div> : null}
      {sp.saved === "removed" ? <div className="notice">Member removed.</div> : null}
      {sp.saved === "revoked" ? <div className="notice">Invitation revoked.</div> : null}

      <div className="card-form">
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Add a team member</h2>
        <p className="meta" style={{ marginBottom: 14 }}>
          If the person already has a Vault account, they&apos;ll be added immediately. Otherwise an invitation link will be created (email sending can be wired later).
        </p>
        <AddMemberForm storeId={store.id} />
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Members</h2>
          <span className="meta">{store.members.length} member{store.members.length === 1 ? "" : "s"}</span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead>
            <tbody>
              {store.members.map((m) => {
                const isLastOwner = m.role === "OWNER" && ownerCount <= 1;
                return (
                  <tr key={m.id}>
                    <td>{m.user.name}{m.userId === member.userId ? <span className="muted"> (you)</span> : null}</td>
                    <td className="muted">{m.user.email}</td>
                    <td>
                      <MemberRoleForm storeId={store.id} memberId={m.id} email={m.user.email} defaultRole={m.role} disabled={isLastOwner} />
                      {isLastOwner ? <div className="help" style={{ marginTop: 6 }}>Last owner cannot be demoted or removed.</div> : null}
                    </td>
                    <td>
                      <RemoveMemberForm storeId={store.id} memberId={m.id} disabled={isLastOwner} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Pending invitations</h2>
          <span className="meta">{store.invitations.length} pending</span>
        </div>
        {store.invitations.length === 0 ? (
          <div className="empty">No pending invitations.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Email</th><th>Role</th><th>Expires</th><th>Invite link</th><th></th></tr></thead>
              <tbody>
                {store.invitations.map((inv) => {
                  const link = `${appUrl}/invite/${inv.token}`;
                  return (
                    <tr key={inv.id}>
                      <td>{inv.email}</td>
                      <td><span className="pill">{inv.role}</span></td>
                      <td className="muted">{inv.expiresAt.toLocaleDateString("en-ZA")}</td>
                      <td><code style={{ fontSize: 12, wordBreak: "break-all" }}>{link}</code></td>
                      <td>
                        <RevokeInviteForm storeId={store.id} invitationId={inv.id} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SiteShell>
  );
}