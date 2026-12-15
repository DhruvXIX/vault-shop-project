import { ForgotPasswordForm } from "@/components/auth-flows";
import { SiteShell } from "@/components/site-shell";

export default function ForgotPasswordPage() {
  return (
    <SiteShell>
      <div className="auth-wrap">
        <div className="eyebrow">Account</div>
        <h1 className="auth-title">Forgot password</h1>
        <p className="meta" style={{ marginTop: 8 }}>
          Enter your email and we&apos;ll send you a link to choose a new password.
        </p>
        <ForgotPasswordForm />
      </div>
    </SiteShell>
  );
}
