import { Suspense } from "react";
import { VerifyEmailPanel } from "@/components/auth-flows";
import { SiteShell } from "@/components/site-shell";

export default function VerifyEmailPage() {
  return (
    <SiteShell>
      <div className="auth-wrap">
        <div className="eyebrow">Account</div>
        <h1 className="auth-title">Verify your email</h1>
        <Suspense fallback={<p className="meta" style={{ marginTop: 24 }}>Loading…</p>}>
          <VerifyEmailPanel />
        </Suspense>
      </div>
    </SiteShell>
  );
}
