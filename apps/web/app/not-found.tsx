import Link from "next/link";
import { SiteShell } from "@/components/site-shell";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="page-head">
        <div className="eyebrow">404</div>
        <h1>This shelf is empty.</h1>
        <p>The page you’re looking for isn’t here. It may have been moved, archived, or never existed.</p>
        <div className="actions"><Link href="/" className="btn primary">Go home</Link><Link href="/browse" className="btn secondary">Browse items</Link></div>
      </div>
    </SiteShell>
  );
}
