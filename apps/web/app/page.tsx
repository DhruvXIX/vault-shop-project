import Image from "next/image";
import Link from "next/link";
import { prisma } from "@vault/db";
import { formatZar } from "@vault/shared";

export const dynamic = "force-dynamic";

type StoreCard = { id: string; name: string; slug: string; tagline: string | null; pickupSuburb: string | null };
type ProductCard = {
  id: string;
  title: string;
  priceCents: number;
  condition: string;
  slug?: string;
  store?: { slug: string };
  images?: { url: string; alt: string | null }[];
};

export default async function HomePage() {
  let stores: StoreCard[] = [];
  let products: ProductCard[] = [];
  let dbReady = true;

  try {
    [stores, products] = await Promise.all([
      prisma.store.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" }, take: 3 }),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        include: { store: { select: { slug: true } }, images: { orderBy: { position: "asc" }, take: 1 } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);
  } catch {
    dbReady = false;
  }

  return (
    <div className="container shell">
      <nav className="nav">
        <Link href="/" className="brand">VAULT</Link>
        <div className="nav-links">
          <Link href="/stores">Stores</Link>
          <Link href="/browse">Browse</Link>
          <span>Sell</span>
          <span>Cart (0)</span>
        </div>
      </nav>

      <section className="hero">
        <div className="eyebrow">South Africa · physical media marketplace</div>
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
          {(stores.length ? stores : fallbackStores).map((store) => (
            <article className="card" key={store.slug}>
              <div style={{ height: 180, background: "linear-gradient(135deg,#efe7da,#d8cbb7)" }} />
              <div className="card-body">
                <h3>{store.name}</h3>
                <div className="meta">{store.tagline ?? "Independent physical media shop"}</div>
                <div className="status open">{store.pickupSuburb ?? "Cape Town"} · Collect today</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>New on the shelves</h2>
          <Link href="/browse">See all →</Link>
        </div>
        <div className="product-grid">
          {(products.length ? products : fallbackProducts).map((product) => {
            const image = product.images?.[0];
            return (
              <article className="product" key={product.id}>
                <div className="img">
                  {image ? <Image src={image.url} alt={image.alt ?? product.title} width={400} height={500} /> : null}
                </div>
                <div className="body">
                  <div className="title">{product.title}</div>
                  <div className="price">{formatZar(product.priceCents)}</div>
                  <span className={`badge ${product.condition}`}>{product.condition.replace("_", " ")}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {!dbReady && (
        <div className="note">
          Database not connected yet. The UI shell is running with fallback content. Set <code>DATABASE_URL</code>, run <code>pnpm db:migrate</code> and <code>pnpm db:seed</code>, then refresh.
        </div>
      )}
    </div>
  );
}

const fallbackStores: StoreCard[] = [
  { id: "s1", slug: "blu-ray-bunker", name: "Blu-Ray Bunker", tagline: "Film & TV · 412 items", pickupSuburb: "Observatory" },
  { id: "s2", slug: "the-retro-cart", name: "The Retro Cart", tagline: "Games · 87 items", pickupSuburb: "Woodstock" },
  { id: "s3", slug: "laserland", name: "Laserland", tagline: "Music · 63 items", pickupSuburb: "Gardens" },
];

const fallbackProducts: ProductCard[] = [
  { id: "1", title: "Fight Club (4K UHD)", priceCents: 42000, condition: "NEW", images: [] },
  { id: "2", title: "Zelda: Ocarina of Time (N64)", priceCents: 185000, condition: "GOOD", images: [] },
  { id: "3", title: "Blue Train (DVD)", priceCents: 18000, condition: "VERY_GOOD", images: [] },
  { id: "4", title: "Alien (4K UHD)", priceCents: 35000, condition: "LIKE_NEW", images: [] },
  { id: "5", title: "Silent Hill 2 (PS2)", priceCents: 70000, condition: "GOOD", images: [] },
];
