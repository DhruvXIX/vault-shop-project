"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";

export function NavAuth() {
  const { data: session, isPending } = useSession();
  if (isPending) return <span className="muted">...</span>;
  if (session?.user) {
    return <Link href="/account">{session.user.name?.split(" ")[0] || "Account"}</Link>;
  }
  return <Link href="/sign-in">Sign in</Link>;
}
