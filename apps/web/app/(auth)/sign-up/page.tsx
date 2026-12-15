import { AuthForm } from "@/components/auth-form";
import { SiteShell } from "@/components/site-shell";

export default function SignUpPage() {
  return (
    <SiteShell>
      <div className="auth-wrap">
        <div className="eyebrow">Create account</div>
        <h1 className="auth-title">Join Vault</h1>
        <p className="meta" style={{ marginTop: 8 }}>Buy physical media from local stores, or open your own shop.</p>
        <AuthForm mode="sign-up" />
      </div>
    </SiteShell>
  );
}
