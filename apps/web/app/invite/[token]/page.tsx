import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession } from "@/lib/guards";
import { AcceptInviteForm } from "@/components/accept-invite-form";

export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await prisma.storeInvitation.findUnique({
    where: { token },
    include: { store: { select: { name: true, slug: true } }, invitedBy: { select: { name: true, email: true } } },
  });
  if (!invite) notFound();

  const session = await getSession().catch(() => null);
  const expired = invite.expiresAt < new Date();
  const accepted = !!invite.acceptedAt;
  const emailMismatch = !!session?.user?.email && session.user.email.toLowerCase() !== invite.email.toLowerCase();
  const next = encodeURIComponent("/invite/" + token);

  return (
    <SiteShell>
      <div className="auth-wrap" style={{ maxWidth: 560 }}>
        <div className="eyebrow">Store invitation</div>
        <h1 className="auth-title">Join {invite.store.name}</h1>
        <p className="meta" style={{ marginTop: 10 }}>
          <strong>{invite.invitedBy.name || invite.invitedBy.email}</strong> invited <strong>{invite.email}</strong> to join{" "}
          <strong>{invite.store.name}</strong> as <span className="pill">{invite.role}</span>.
        </p>

        {accepted ? (
          <div className="notice">This invitation has already been accepted. <Link className="link" href="/dashboard">Go to dashboard</Link>.</div>
        ) : expired ? (
          <div className="notice">This invitation expired on {invite.expiresAt.toLocaleDateString("en-ZA")}. Ask the store owner to send a new one.</div>
        ) : !session?.user ? (
          <div className="stack" style={{ marginTop: 20 }}>
            <div className="notice">Sign in or create an account with <strong>{invite.email}</strong> to accept this invitation.</div>
            <div className="inline">
              <Link className="btn primary" href={"/sign-in?next=" + next}>Sign in</Link>
              <Link className="btn secondary" href={"/sign-up?next=" + next}>Create account</Link>
            </div>
          </div>
        ) : emailMismatch ? (
          <div className="notice">
            You&apos;re signed in as <strong>{session.user.email}</strong>, but this invitation was sent to <strong>{invite.email}</strong>.
            Sign out and sign in with the invited email to accept it.
          </div>
        ) : (
          <AcceptInviteForm token={token} />
        )}
      </div>
    </SiteShell>
  );
}