import Link from "next/link";
import { prisma } from "@vault/db";

export const dynamic = "force-dynamic";

export default async function StoresPage() {
  const stores = await prisma.store.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }).catch(() => []);
  return (
    <div className="container shell">
      <nav className="nav"><Link href="/" className="brand">VAULT</Link></nav>
      <section className="section">
        <div className="section-head"><h2>Stores</h2><span>{stores.length} active</span></div>
        <div className="grid">
          {stores.map((s) => (
            <Link key={s.id} href={`/stores/${s.slug}`} className="card">
              <div style={{ height: 160, background: "linear-gradient(135deg,#efe7da,#d8cbb7)" }} />
              <div className="card-body">
                <h3>{s.name}</h3>
                <div className="meta">{s.tagline ?? s.pickupSuburb ?? "Physical media store"}</div>
                <div className="status open">{s.pickupCity ?? "South Africa"}</div>
              </div>
            </Link>
          ))}
          {!stores.length && <div className="note">No stores yet. Run <code>pnpm db:seed</code> or create one in Phase 2.</div>}
        </div>
      </section>
    </div>
  );
}
