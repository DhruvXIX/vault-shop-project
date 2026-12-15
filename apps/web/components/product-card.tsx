import Image from "next/image";
import Link from "next/link";
import { formatZar } from "@vault/shared";
import { conditionLabel, safeImage } from "@/lib/format";

export type ProductCardData = {
  title: string;
  slug: string;
  priceCents: number;
  condition: string;
  storeSlug: string;
  storeName?: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const image = safeImage(product.imageUrl);
  return (
    <Link href={`/stores/${product.storeSlug}/${product.slug}`} className="product">
      <div className="img">
        {image ? <Image src={image} alt={product.imageAlt ?? product.title} width={400} height={500} unoptimized /> : <div className="img-fallback" />}
      </div>
      <div className="body">
        <div className="title">{product.title}</div>
        {product.storeName ? <div className="meta">{product.storeName}</div> : null}
        <div className="price">{formatZar(product.priceCents)}</div>
        <span className={`badge ${product.condition}`}>{conditionLabel(product.condition)}</span>
      </div>
    </Link>
  );
}
