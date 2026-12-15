import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { SiteShell } from "@/components/site-shell";
import { isPlatformAdmin, requireUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await requireUser();
  const user = session.user;
  const admin = isPlatformAdmin(user.email);
  return (
    <SiteShell>
      <div className="page-head">
        <div className="eyebrow">Account</div>
        <h1>{user.name}</h1>
        <p>
          {user.email}{" "}
          <span className={`pill ${user.emailVerified ? "ACTIVE" : ""}`}>
            {user.emailVerified ? "verified" : "email not verified"}
          </span>
        </p>
      </div>
      <div className="inline" style={{ marginTop: 8 }}>
        <Link className="btn primary" href="/dashboard">Go to dashboard</Link>
        {admin ? <Link className="btn secondary" href="/admin/stores">Admin: stores</Link> : null}
        <SignOutButton />
      </div>
      <div className="notice" style={{ maxWidth: 720 }}>
        Order history and pickup codes will appear here once checkout is live (Phase 3). For now, this account lets you
        create and manage a store.
      </div>
    </SiteShell>
  );
}
