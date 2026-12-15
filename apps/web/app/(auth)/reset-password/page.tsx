import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth-flows";
import { SiteShell } from "@/components/site-shell";

export default function ResetPasswordPage() {
  return (
    <SiteShell>
      <div className="auth-wrap">
        <div className="eyebrow">Account</div>
        <h1 className="auth-title">Choose a new password</h1>
        <Suspense fallback={<p className="meta" style={{ marginTop: 24 }}>Loading…</p>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </SiteShell>
  );
}
