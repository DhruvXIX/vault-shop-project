"use client";

import { SiteShell } from "@/components/site-shell";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <SiteShell>
      <div className="page-head">
        <div className="eyebrow">Something went wrong</div>
        <h1>We couldn’t load that page.</h1>
        <p>Try again. If it keeps happening, check the database connection and server logs.</p>
        <div className="actions"><button className="btn primary" onClick={reset}>Try again</button></div>
      </div>
    </SiteShell>
  );
}
