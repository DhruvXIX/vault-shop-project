import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@vault/db";
import { formatZar } from "@vault/shared";
import { SiteShell } from "@/components/site-shell";
import { conditionLabel, safeImage } from "@/lib/format";
import { getStoreOpenState } from "@/lib/store-hours";

export const dynamic = "force-dynamic";
type Params = Promise<{ storeSlug: string; productSlug: string }>;

export default async function ProductPage({ params }: { params: Params }) {
  const { storeSlug, productSlug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug: productSlug, status: "ACTIVE", store: { slug: storeSlug, status: "ACTIVE" } },
    include: {
      store: true,
      category: true,
      images: { orderBy: { position: "asc" } },
      inventory: true,
    },
  }).catch(() => null);
  if (!product) notFound();

  const [related] = await Promise.all([
    prisma.product.findMany({
      where: { storeId: product.storeId, status: "ACTIVE", id: { not: product.id }, categoryId: product.categoryId },
      take: 4,
      orderBy: { createdAt: "desc" },
      include: { images: { take: 1, orderBy: { position: "asc" } }, store: { select: { slug: true, name: true } } },
    }).catch(() => []),
  ]);

  const open = getStoreOpenState(product.store.openingHours, product.store.timezone);
  const image = safeImage(product.images[0]?.url);
  const available = Math.max(0, (product.inventory?.quantity ?? 0) - (product.inventory?.reserved ?? 0));
  const attrs = (product.attributes && typeof product.attributes === "object" ? product.attributes : {}) as Record<string, unknown>;

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/stores">Stores</Link> / <Link href={`/stores/${product.store.slug}`}>{product.store.name}</Link> / {product.title}
      </div>

      <div className="detail">
        <div className="gallery">
          {image ? <Image src={image} alt={product.images[0]?.alt ?? product.title} width={900} height={1125} priority unoptimized /> : <div className="img-fallback" style={{ height: "100%" }} />}
        </div>

        <div className="detail-info">
          <div className="kicker">{product.category.name}</div>
          <h1>{product.title}</h1>
          <div className="meta"><Link href={`/stores/${product.store.slug}`} style={{ color: "var(--accent)" }}>{product.store.name}</Link> · {[product.store.pickupSuburb, product.store.pickupCity].filter(Boolean).join(", ")}</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <div className="price-lg">{formatZar(product.priceCents)}</div>
            <span className={`badge ${product.condition}`}>{conditionLabel(product.condition)}</span>
            <span className={`status ${available > 0 ? "open" : "closed"}`}>{available > 0 ? (available === 1 ? "1 copy left" : `${available} available`) : "Sold out"}</span>
          </div>

          <div className="actions">
            <button className="btn primary" type="button" disabled={available <= 0}>{available > 0 ? "Add to cart (Phase 3)" : "Sold out"}</button>
            <Link href={`/stores/${product.store.slug}`} className="btn secondary">More from this shop</Link>
          </div>

          <div className="specs">
            <div className="spec"><span>Condition</span><span>{conditionLabel(product.condition)}</span></div>
            {Object.entries(attrs).slice(0, 8).map(([k, v]) => (
              <div className="spec" key={k}><span>{k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}</span><span>{String(v)}</span></div>
            ))}
            {product.sku ? <div className="spec"><span>SKU</span><span style={{ fontFamily: "var(--font-mono)" }}>{product.sku}</span></div> : null}
          </div>

          {product.description ? <p className="prose">{product.description}</p> : null}

          <div className="callout">
            <strong style={{ color: "var(--ink)", display: "block", marginBottom: 4 }}>Pickup</strong>
            {[product.store.pickupLine1, product.store.pickupSuburb, product.store.pickupCity].filter(Boolean).join(", ")}
            <div style={{ marginTop: 6 }} className={open.open ? "status open" : "status closed"}>{open.label}</div>
            <div style={{ marginTop: 6 }}>You'll get a 6-character pickup code after payment — one per shop.</div>
          </div>
        </div>
      </div>

      {related.length ? (
        <section className="section">
          <div className="section-head"><h2>More from this shop</h2><Link href={`/stores/${product.store.slug}`}>View store →</Link></div>
          <div className="product-grid">
            {related.map((p) => (
              <Link key={p.id} href={`/stores/${p.store.slug}/${p.slug}`} className="product">
                <div className="img">{safeImage(p.images[0]?.url) ? <Image src={p.images[0]!.url} alt={p.title} width={400} height={500} unoptimized /> : <div className="img-fallback" />}</div>
                <div className="body">
                  <div className="title">{p.title}</div>
                  <div className="price">{formatZar(p.priceCents)}</div>
                  <span className={`badge ${p.condition}`}>{conditionLabel(p.condition)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}

