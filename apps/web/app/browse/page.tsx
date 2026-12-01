import Image from "next/image";
import Link from "next/link";
import { prisma } from "@vault/db";
import { formatZar } from "@vault/shared";

export const dynamic = "force-dynamic";

export default async function BrowsePage() {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    include: { store: { select: { slug: true, name: true } }, images: { take: 1, orderBy: { position: "asc" } } },
    orderBy: { createdAt: "desc" },
    take: 24,
  }).catch(() => []);

  return (
    <div className="container shell">
      <nav className="nav"><Link href="/" className="brand">VAULT</Link></nav>
      <section className="section">
        <div className="section-head"><h2>Browse</h2><span>{products.length} items</span></div>
        <div className="product-grid">
          {products.map((p) => (
            <article className="product" key={p.id}>
              <div className="img">{p.images[0] ? <Image src={p.images[0].url} alt={p.title} width={400} height={500} /> : null}</div>
              <div className="body">
                <div className="title">{p.title}</div>
                <div className="meta">{p.store.name}</div>
                <div className="price">{formatZar(p.priceCents)}</div>
                <span className={`badge ${p.condition}`}>{p.condition.replace("_", " ")}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
