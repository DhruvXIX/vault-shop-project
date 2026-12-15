import { AuthForm } from "@/components/auth-form";
import { SiteShell } from "@/components/site-shell";

export default function SignInPage() {
  return (
    <SiteShell>
      <div className="auth-wrap">
        <div className="eyebrow">Account</div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="meta" style={{ marginTop: 8 }}>Sign in to manage orders, stores and pickup codes.</p>
        <AuthForm mode="sign-in" />
      </div>
    </SiteShell>
  );
}
