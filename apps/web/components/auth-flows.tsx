"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  requestPasswordReset,
  resetPassword,
  sendVerificationEmail,
  verifyEmail,
} from "@/lib/auth-client";

function errorText(error: { message?: string } | null | undefined, fallback: string) {
  return error?.message ?? fallback;
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") || "");
    setLoading(true);
    setError(null);
    const res = await requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (res.error) {
      setError(errorText(res.error, "Could not send the reset email."));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="notice" style={{ marginTop: 24 }}>
        If an account exists for that email, a reset link is on its way. Check your inbox (and your spam folder).
        <div style={{ marginTop: 12 }}><Link className="link" href="/sign-in">Back to sign in</Link></div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      <button className="btn primary" type="submit" disabled={loading}>
        {loading ? "Sending..." : "Send reset link"}
      </button>
      <p className="meta"><Link className="link" href="/sign-in">Back to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirm") || "");
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await resetPassword({ newPassword: password, token });
    setLoading(false);
    if (res.error) {
      setError(errorText(res.error, "Could not reset your password. The link may have expired."));
      return;
    }
    setDone(true);
  }

  if (!token) {
    return (
      <div className="notice" style={{ marginTop: 24 }}>
        This link is missing its token. Request a new one from <Link className="link" href="/forgot-password">forgot password</Link>.
      </div>
    );
  }

  if (done) {
    return (
      <div className="notice" style={{ marginTop: 24 }}>
        Your password has been changed. <Link className="link" href="/sign-in">Sign in</Link> with the new password.
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <div className="field">
        <label htmlFor="confirm">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      <button className="btn primary" type="submit" disabled={loading}>
        {loading ? "Saving..." : "Set new password"}
      </button>
    </form>
  );
}

export function VerifyEmailPanel() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  async function verify() {
    setState("working");
    setMessage(null);
    const res = await verifyEmail({ query: { token } });
    if (res.error) {
      setState("error");
      setMessage(errorText(res.error, "This verification link is invalid or has expired."));
      return;
    }
    setState("done");
  }

  async function resend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") || "");
    setResendStatus("Sending...");
    const res = await sendVerificationEmail({
      email,
      callbackURL: `${window.location.origin}/verify-email`,
    });
    setResendStatus(res.error ? errorText(res.error, "Could not send the email.") : "Sent. Check your inbox.");
  }

  return (
    <div style={{ marginTop: 24 }}>
      {token ? (
        state === "done" ? (
          <div className="notice">Your email is verified. <Link className="link" href="/sign-in">Sign in</Link>.</div>
        ) : (
          <>
            {message ? <div className="form-error" role="alert">{message}</div> : null}
            <button className="btn primary" type="button" onClick={verify} disabled={state === "working"}>
              {state === "working" ? "Verifying..." : "Verify my email"}
            </button>
          </>
        )
      ) : (
        <div className="notice">Open the verification link from your email to confirm your address.</div>
      )}

      <form className="form" onSubmit={resend} style={{ marginTop: 24 }}>
        <div className="field">
          <label htmlFor="resend-email">Need a new verification email?</label>
          <input id="resend-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        </div>
        {resendStatus ? <div className="meta" role="status">{resendStatus}</div> : null}
        <button className="btn secondary" type="submit">Resend verification email</button>
      </form>
    </div>
  );
}
