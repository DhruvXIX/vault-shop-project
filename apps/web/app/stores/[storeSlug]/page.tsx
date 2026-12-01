import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@vault/db";
import { ProductCard } from "@/components/product-card";
import { SiteShell } from "@/components/site-shell";
import { getStoreOpenState } from "@/lib/store-hours";

export const dynamic = "force-dynamic";
type Params = Promise<{ storeSlug: string }>;
type SearchParams = Promise<{ category?: string; sort?: string }>;

export default async function StorePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { storeSlug } = await params;
  const sp = await searchParams;
  const category = sp.category?.trim();
  const sort = sp.sort === "price_asc" ? "price_asc" : sp.sort === "price_desc" ? "price_desc" : "newest";

  const store = await prisma.store.findFirst({
    where: { slug: storeSlug, status: "ACTIVE" },
    include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
  }).catch(() => null);
  if (!store) notFound();

  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      where: { storeId: null, products: { some: { storeId: store.id, status: "ACTIVE" } } },
      orderBy: [{ position: "asc" }, { name: "asc" }],
    }).catch(() => []),
    prisma.product.findMany({
      where: { storeId: store.id, status: "ACTIVE", ...(category ? { category: { slug: category } } : {}) },
      orderBy: sort === "price_asc" ? { priceCents: "asc" } : sort === "price_desc" ? { priceCents: "desc" } : { createdAt: "desc" },
      include: { images: { take: 1, orderBy: { position: "asc" } } },
    }).catch(() => []),
  ]);

  const open = getStoreOpenState(store.openingHours, store.timezone);

  return (
    <SiteShell>
      <div className="breadcrumb"><Link href="/stores">Stores</Link> / {store.name}</div>
      <section className="store-banner">
        <div className="top">
          <div>
            <div className="kicker">{store.pickupSuburb ?? store.pickupCity ?? "South Africa"}</div>
            <h1>{store.name}</h1>
          </div>
          <div className={`status ${open.open ? "open" : "closed"}`}>{open.label}</div>
        </div>
        <p className="meta">{store.tagline ?? store.description ?? "Independent physical media store."}</p>
        <div className="store-meta">
          <span>{store._count.products} items</span>
          <span>{[store.pickupLine1, store.pickupSuburb, store.pickupCity].filter(Boolean).join(", ")}</span>
          <span>Pickup only</span>
        </div>
      </section>

      <div className="filters">
        <Link className={`chip ${!category ? "active" : ""}`} href={`/stores/${store.slug}`}>All {store._count.products}</Link>
        {categories.map((c) => (
          <Link key={c.id} className={`chip ${category === c.slug ? "active" : ""}`} href={`/stores/${store.slug}?category=${c.slug}&sort=${sort}`}>{c.name}</Link>
        ))}
      </div>

      <div className="results-head">
        <span>{products.length} item{products.length === 1 ? "" : "s"}</span>
        <div style={{ display: "flex", gap: 12 }}>
          <Link href={`/stores/${store.slug}?${new URLSearchParams({ ...(category ? { category } : {}), sort: "newest" })}`} className={sort === "newest" ? "chip active" : "chip"}>Newest</Link>
          <Link href={`/stores/${store.slug}?${new URLSearchParams({ ...(category ? { category } : {}), sort: "price_asc" })}`} className={sort === "price_asc" ? "chip active" : "chip"}>Price ↑</Link>
          <Link href={`/stores/${store.slug}?${new URLSearchParams({ ...(category ? { category } : {}), sort: "price_desc" })}`} className={sort === "price_desc" ? "chip active" : "chip"}>Price ↓</Link>
        </div>
      </div>

      <div className="product-grid">
        {products.map((p) => (
          <ProductCard key={p.id} product={{ title: p.title, slug: p.slug, priceCents: p.priceCents, condition: p.condition, storeSlug: store.slug, imageUrl: p.images[0]?.url, imageAlt: p.images[0]?.alt }} />
        ))}
      </div>
      {!products.length && <div className="empty">No items in this shelf yet.</div>}

      {store.description ? <section className="section"><div className="section-head"><h2>About this shop</h2></div><p className="prose">{store.description}</p></section> : null}
      <section className="section">
        <div className="section-head"><h2>Pickup</h2></div>
        <div className="callout">
          {[store.pickupLine1, store.pickupLine2, store.pickupSuburb, store.pickupCity, store.pickupProvince].filter(Boolean).join(", ")}
          {store.pickupInstructions ? <div style={{ marginTop: 8 }}>{store.pickupInstructions}</div> : null}
        </div>
      </section>
    </SiteShell>
  );
}
