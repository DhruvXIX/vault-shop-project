import { SiteShell } from "@/components/site-shell";

export default function Loading() {
  return (
    <SiteShell>
      <div className="page-head"><div className="eyebrow">Loading</div><h1>Getting the shelves ready…</h1></div>
      <div className="product-grid">
        {Array.from({ length: 5 }).map((_, i) => (
          <div className="product" key={i}><div className="img"><div className="img-fallback" /></div><div className="body"><div className="meta">Loading…</div></div></div>
        ))}
      </div>
    </SiteShell>
  );
}
