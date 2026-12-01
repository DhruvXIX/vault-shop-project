-- Full-text search and check constraints for Vault

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('simple', coalesce("description", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce("attributes"::text, '')), 'C')
  ) STORED;

CREATE INDEX IF NOT EXISTS "Product_search_idx" ON "Product" USING gin ("searchVector");
CREATE INDEX IF NOT EXISTS "Product_title_trgm_idx" ON "Product" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Product_price_idx" ON "Product" ("priceCents");

-- NULLs are distinct in unique indexes, so platform-wide category slugs need a partial index.
CREATE UNIQUE INDEX IF NOT EXISTS "Category_global_slug_idx" ON "Category" ("slug") WHERE "storeId" IS NULL;

ALTER TABLE "SubOrder"
  ADD CONSTRAINT "SubOrder_net_check"
  CHECK ("vendorNetCents" = "subtotalCents" - "commissionCents");

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "OrderItem_line_check"
  CHECK ("lineTotalCents" = "unitPriceCents" * "quantity");
