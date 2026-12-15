import Link from "next/link";
import { prisma } from "@vault/db";
import { ProductCard } from "@/components/product-card";
import { SiteShell } from "@/components/site-shell";
import { getStoreOpenState } from "@/lib/store-hours";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stores, products] = await Promise.all([
    prisma.store.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      take: 3,
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
    }).catch(() => []),
    prisma.product.findMany({
      where: { status: "ACTIVE", store: { status: "ACTIVE" } },
      include: { store: { select: { slug: true, name: true } }, images: { orderBy: { position: "asc" }, take: 1 } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }).catch(() => []),
  ]);

  return (
    <SiteShell>
      <section className="hero">
        <div className="eyebrow">South Africa - physical media marketplace</div>
        <h1>Physical media, still physical.</h1>
        <p>Independent shops for Blu-rays, retro games, music and books. Real shelves. Collect today.</p>
        <div className="actions">
          <Link href="/stores" className="btn primary">Browse the stores</Link>
          <Link href="/browse" className="btn secondary">New arrivals</Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Shops</h2>
          <Link href="/stores">All stores →</Link>
        </div>
        <div className="grid">
          {stores.map((store) => {
            const open = getStoreOpenState(store.openingHours, store.timezone);
            return (
              <Link href={`/stores/${store.slug}`} className="card" key={store.id}>
                <div className="card-cover" />
                <div className="card-body">
                  <h3>{store.name}</h3>
                  <div className="meta">{store.tagline ?? store.pickupSuburb ?? "Independent physical media shop"}</div>
                  <div className="meta">{store._count.products} items · {store.pickupSuburb ?? store.pickupCity ?? "South Africa"}</div>
                  <div className={`status ${open.open ? "open" : "closed"}`}>{open.label}</div>
                </div>
              </Link>
            );
          })}
          {!stores.length && <div className="note">No active stores yet. Set <code>DATABASE_URL</code>, run migrations and seed data.</div>}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>New on the shelves</h2>
          <Link href="/browse">See all →</Link>
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={{
                title: product.title,
                slug: product.slug,
                priceCents: product.priceCents,
                condition: product.condition,
                storeSlug: product.store.slug,
                storeName: product.store.name,
                imageUrl: product.images[0]?.url,
                imageAlt: product.images[0]?.alt,
              }}
            />
          ))}
          {!products.length && <div className="empty">No products yet. Seed the database to see the storefront.</div>}
        </div>
      </section>
    </SiteShell>
  );
}


