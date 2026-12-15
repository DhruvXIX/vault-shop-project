"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <button
      className="btn secondary"
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await signOut();
        router.push("/");
        router.refresh();
      }}
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
