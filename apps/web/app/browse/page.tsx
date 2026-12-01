import Link from "next/link";
import { Prisma, prisma } from "@vault/db";
import { ProductCard } from "@/components/product-card";
import { SiteShell } from "@/components/site-shell";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; category?: string; condition?: string | string[]; min?: string; max?: string; sort?: string }>;

const CONDITIONS = ["NEW", "LIKE_NEW", "VERY_GOOD", "GOOD", "ACCEPTABLE"] as const;

function asArray(v?: string | string[]) { return !v ? [] : Array.isArray(v) ? v : [v]; }
function toInt(v?: string) { const n = Number(v); return Number.isFinite(n) ? Math.floor(n) : undefined; }

export default async function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = params.q?.trim();
  const category = params.category?.trim();
  const conditions = asArray(params.condition).filter((c): c is (typeof CONDITIONS)[number] => CONDITIONS.includes(c as any));
  const min = toInt(params.min);
  const max = toInt(params.max);
  const sort = params.sort === "price_asc" ? "price_asc" : params.sort === "price_desc" ? "price_desc" : "newest";

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    store: { status: "ACTIVE" },
    ...(category ? { category: { slug: category } } : {}),
    ...(conditions.length ? { condition: { in: conditions } } : {}),
    ...(min !== undefined || max !== undefined ? { priceCents: { ...(min !== undefined ? { gte: min * 100 } : {}), ...(max !== undefined ? { lte: max * 100 } : {}) } } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }, { store: { name: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput = sort === "price_asc" ? { priceCents: "asc" } : sort === "price_desc" ? { priceCents: "desc" } : { createdAt: "desc" };

  const [categories, products] = await Promise.all([
    prisma.category.findMany({ where: { storeId: null }, orderBy: [{ position: "asc" }, { name: "asc" }] }).catch(() => []),
    prisma.product.findMany({ where, orderBy, take: 48, include: { store: { select: { slug: true, name: true } }, images: { take: 1, orderBy: { position: "asc" } } } }).catch(() => []),
  ]);

  return (
    <SiteShell>
      <div className="page-head">
        <div className="eyebrow">Browse</div>
        <h1>Find the copy worth keeping.</h1>
        <p>Search across every store. Filter by category, condition and price. Pickup-only for now.</p>
      </div>

      <form className="layout" action="/browse">
        <aside className="panel">
          <h2>Filters</h2>
          <div className="field"><label htmlFor="q">Search</label><input id="q" name="q" type="text" defaultValue={q} placeholder="Title, store..." /></div>
          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" defaultValue={category ?? ""}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <fieldset className="field">
            <legend>Condition</legend>
            <div className="checks">
              {CONDITIONS.map((c) => (
                <label key={c}><input type="checkbox" name="condition" value={c} defaultChecked={conditions.includes(c)} /> {c.replaceAll("_", " ")}</label>
              ))}
            </div>
          </fieldset>
          <div className="field"><label htmlFor="min">Min price (R)</label><input id="min" name="min" type="number" min="0" defaultValue={min} /></div>
          <div className="field"><label htmlFor="max">Max price (R)</label><input id="max" name="max" type="number" min="0" defaultValue={max} /></div>
          <div className="field">
            <label htmlFor="sort">Sort</label>
            <select id="sort" name="sort" defaultValue={sort}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
          <button className="btn primary" type="submit">Apply filters</button>
          <Link href="/browse" className="btn secondary" style={{ marginTop: 8 }}>Clear</Link>
        </aside>

        <section>
          <div className="results-head"><span>{products.length} item{products.length === 1 ? "" : "s"}</span><span>{sort === "newest" ? "Newest first" : sort === "price_asc" ? "Price low to high" : "Price high to low"}</span></div>
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={{ title: p.title, slug: p.slug, priceCents: p.priceCents, condition: p.condition, storeSlug: p.store.slug, storeName: p.store.name, imageUrl: p.images[0]?.url, imageAlt: p.images[0]?.alt }} />
            ))}
          </div>
          {!products.length && <div className="empty">No items match these filters. <Link href="/browse">Clear filters</Link>.</div>}
        </section>
      </form>
    </SiteShell>
  );
}
