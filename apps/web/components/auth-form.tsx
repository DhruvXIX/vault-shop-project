"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { signIn, signUp } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");
    const name = String(form.get("name") || "");
    const phone = String(form.get("phone") || "");

    const res =
      mode === "sign-up"
        ? await signUp.email({ name, email, password, callbackURL: next, ...(phone ? { phone } : {}) } as Parameters<typeof signUp.email>[0])
        : await signIn.email({ email, password, callbackURL: next });

    setLoading(false);
    if (res.error) {
      setError(res.error.message ?? "Something went wrong.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {mode === "sign-up" ? (
        <>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" type="text" required autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="phone">Phone (for pickup)</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+27..." />
          </div>
        </>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete={mode === "sign-up" ? "new-password" : "current-password"} />
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      <button className="btn primary" type="submit" disabled={loading}>
        {loading ? "Please wait..." : mode === "sign-up" ? "Create account" : "Sign in"}
      </button>
      {mode === "sign-in" ? (
        <p className="meta"><Link href="/forgot-password" className="link">Forgot your password?</Link></p>
      ) : null}
      <p className="meta">
        {mode === "sign-up" ? (
          <>Already have an account? <Link href={next !== "/dashboard" ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"} className="link">Sign in</Link></>
        ) : (
          <>New here? <Link href={next !== "/dashboard" ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"} className="link">Create an account</Link></>
        )}
      </p>
    </form>
  );
}
