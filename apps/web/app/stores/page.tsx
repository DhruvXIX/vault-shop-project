import Link from "next/link";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getStoreOpenState } from "@/lib/store-hours";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; category?: string; open?: string }>;

export default async function StoresPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = params.q?.trim();
  const category = params.category?.trim();
  const openOnly = params.open === "1";

  const [categories, stores] = await Promise.all([
    prisma.category.findMany({ where: { storeId: null }, orderBy: [{ position: "asc" }, { name: "asc" }] }).catch(() => []),
    prisma.store.findMany({
      where: {
        status: "ACTIVE",
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { tagline: { contains: q, mode: "insensitive" } }, { pickupSuburb: { contains: q, mode: "insensitive" } }] } : {}),
        ...(category ? { products: { some: { status: "ACTIVE", category: { slug: category } } } } : {}),
      },
      orderBy: { name: "asc" },
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
    }).catch(() => []),
  ]);

  const visible = stores.filter((s) => !openOnly || getStoreOpenState(s.openingHours, s.timezone).open);

  return (
    <SiteShell>
      <div className="page-head">
        <div className="eyebrow">Stores</div>
        <h1>Walk into a real shelf.</h1>
        <p>Independent physical media shops across South Africa. Browse by category, check pickup hours, and collect in person.</p>
      </div>

      <form className="layout" action="/stores">
        <aside className="panel">
          <h2>Filters</h2>
          <div className="field">
            <label htmlFor="q">Search stores</label>
            <input id="q" name="q" type="text" defaultValue={q} placeholder="Name, suburb..." />
          </div>
          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" defaultValue={category ?? ""}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div className="checks">
            <label><input type="checkbox" name="open" value="1" defaultChecked={openOnly} /> Open now</label>
          </div>
          <button className="btn primary" type="submit">Apply filters</button>
          <Link href="/stores" className="btn secondary" style={{ marginTop: 8 }}>Clear</Link>
        </aside>

        <section>
          <div className="results-head">
            <span>{visible.length} store{visible.length === 1 ? "" : "s"}</span>
            <span>{openOnly ? "Open now" : "All hours"}</span>
          </div>
          <div className="grid">
            {visible.map((store) => {
              const open = getStoreOpenState(store.openingHours, store.timezone);
              return (
                <Link key={store.id} href={`/stores/${store.slug}`} className="card">
                  <div className="card-cover" />
                  <div className="card-body">
                    <h3>{store.name}</h3>
                    <div className="meta">{store.tagline ?? "Physical media shop"}</div>
                    <div className="meta">{store._count.products} items · {[store.pickupSuburb, store.pickupCity].filter(Boolean).join(", ")}</div>
                    <div className={`status ${open.open ? "open" : "closed"}`}>{open.label}</div>
                  </div>
                </Link>
              );
            })}
          </div>
          {!visible.length && <div className="empty">No stores match these filters. <Link href="/stores">Clear filters</Link>.</div>}
        </section>
      </form>
    </SiteShell>
  );
}
