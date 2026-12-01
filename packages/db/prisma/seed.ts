import { PrismaClient, CategoryKind, ProductCondition, StoreRole, StoreStatus, SubOrderStatus, OrderStatus, PaymentStatus } from "@prisma/client";
import { commissionFor } from "@vault/shared";

const prisma = new PrismaClient();

function slugify(input: string) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.subOrder.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.storeInvitation.deleteMany();
  await prisma.storeBankAccount.deleteMany();
  await prisma.storeMember.deleteMany();
  await prisma.store.deleteMany();
  await prisma.verification.deleteMany();
  await prisma.account.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const owner = await prisma.user.create({ data: { name: "Sipho M", email: "owner@vault.local", emailVerified: true, phone: "0820000001" } });
  const employee = await prisma.user.create({ data: { name: "Lebo K", email: "employee@vault.local", emailVerified: true, phone: "0820000002" } });
  const customer = await prisma.user.create({ data: { name: "Ruvimbo M", email: "customer@vault.local", emailVerified: true, phone: "0720000003" } });
  const admin = await prisma.user.create({ data: { name: "Admin Naidoo", email: "admin@vault.local", emailVerified: true } });

  const categories = await Promise.all([
    prisma.category.create({ data: { name: "Film & TV", slug: "film-tv", kind: CategoryKind.FILM, position: 1 } }),
    prisma.category.create({ data: { name: "Video Games", slug: "video-games", kind: CategoryKind.GAME, position: 2 } }),
    prisma.category.create({ data: { name: "Music", slug: "music", kind: CategoryKind.MUSIC, position: 3 } }),
    prisma.category.create({ data: { name: "Books", slug: "books", kind: CategoryKind.BOOK, position: 4 } }),
  ]);
  const [film, games, music] = categories;

  const stores = await Promise.all([
    prisma.store.create({
      data: {
        slug: "blu-ray-bunker",
        name: "Blu-Ray Bunker",
        tagline: "Cult cinema, imports and out-of-print discs.",
        description: "Two racks of cult cinema, imports and out-of-print discs. Everything graded by hand.",
        status: StoreStatus.ACTIVE,
        pickupLine1: "12 Lower Main Rd",
        pickupSuburb: "Observatory",
        pickupCity: "Cape Town",
        pickupProvince: "Western Cape",
        pickupPostalCode: "7925",
        openingHours: { mon: [{ open: "09:00", close: "18:00" }], tue: [{ open: "09:00", close: "18:00" }], wed: [{ open: "09:00", close: "18:00" }], thu: [{ open: "09:00", close: "18:00" }], fri: [{ open: "09:00", close: "18:00" }], sat: [{ open: "09:00", close: "16:00" }] },
        approvedAt: new Date(),
      },
    }),
    prisma.store.create({
      data: {
        slug: "the-retro-cart",
        name: "The Retro Cart",
        tagline: "Cartridges, discs and boxed classics.",
        description: "Retro games graded honestly, from loose carts to complete-in-box gems.",
        status: StoreStatus.ACTIVE,
        pickupLine1: "8 Albert Rd",
        pickupSuburb: "Woodstock",
        pickupCity: "Cape Town",
        pickupProvince: "Western Cape",
        pickupPostalCode: "7915",
        openingHours: { mon: [{ open: "10:00", close: "17:00" }], tue: [{ open: "10:00", close: "17:00" }], wed: [{ open: "10:00", close: "17:00" }], thu: [{ open: "10:00", close: "17:00" }], fri: [{ open: "10:00", close: "17:00" }], sat: [{ open: "10:00", close: "14:00" }] },
        approvedAt: new Date(),
      },
    }),
  ]);

  for (const store of stores) {
    await prisma.storeMember.create({ data: { storeId: store.id, userId: owner.id, role: StoreRole.OWNER } });
    await prisma.storeMember.create({ data: { storeId: store.id, userId: employee.id, role: StoreRole.EMPLOYEE } });
  }

  const products = [
    { store: stores[0], cat: film, title: "Fight Club (4K UHD)", condition: ProductCondition.NEW, priceCents: 42000, attributes: { format: "UHD_4K", region: "B", runtimeMinutes: 139, studio: "Disney / Fox", releaseYear: 1999 } },
    { store: stores[0], cat: film, title: "Alien (4K UHD)", condition: ProductCondition.LIKE_NEW, priceCents: 35000, attributes: { format: "UHD_4K", region: "B", runtimeMinutes: 117, studio: "20th Century", releaseYear: 1979 } },
    { store: stores[0], cat: film, title: "Blue Train (DVD)", condition: ProductCondition.VERY_GOOD, priceCents: 18000, attributes: { format: "DVD", region: "2" } },
    { store: stores[1], cat: games, title: "Zelda: Ocarina of Time (N64)", condition: ProductCondition.GOOD, priceCents: 185000, attributes: { platform: "N64", completeness: "CIB", region: "PAL" } },
    { store: stores[1], cat: music, title: "Radiohead - OK Computer (CD)", condition: ProductCondition.VERY_GOOD, priceCents: 22000, attributes: { format: "CD", label: "Parlophone" } },
  ];

  const createdProducts = [] as { id: string; storeId: string; priceCents: number; title: string; condition: ProductCondition }[];
  for (const p of products) {
    const product = await prisma.product.create({
      data: {
        storeId: p.store.id,
        categoryId: p.cat.id,
        slug: slugify(p.title),
        title: p.title,
        description: `${p.title} - graded and ready for pickup.`,
        condition: p.condition,
        priceCents: p.priceCents,
        attributes: p.attributes,
        status: "ACTIVE",
        inventory: { create: { quantity: 2, reserved: 0, lowStockThreshold: 1 } },
        images: { create: [{ key: `seed/${slugify(p.title)}.jpg`, url: `https://picsum.photos/seed/${slugify(p.title)}/800/1000`, position: 0, alt: p.title }] },
      },
    });
    createdProducts.push({ id: product.id, storeId: product.storeId, priceCents: product.priceCents, title: product.title, condition: product.condition });
  }

  // Sample paid order with 2 sub-orders
  const ref = "VLT-SEED001";
  const now = new Date();
  const [a1, a2, , b1] = createdProducts;
  if (!a1 || !a2 || !b1) throw new Error("Seed expected at least 4 products");
  const subAItems = [a1, a2];
  const subBItems = [b1];
  const subASubtotal = subAItems.reduce((s, i) => s + i.priceCents, 0);
  const subBSubtotal = subBItems.reduce((s, i) => s + i.priceCents, 0);
  const subACommission = commissionFor({ subtotalCents: subASubtotal, commissionBps: 1000, minCommissionCents: 500 });
  const subBCommission = commissionFor({ subtotalCents: subBSubtotal, commissionBps: 1000, minCommissionCents: 500 });
  const subtotal = subASubtotal + subBSubtotal;
  const commission = subACommission + subBCommission;

  const order = await prisma.order.create({
    data: {
      reference: ref,
      userId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone!,
      status: OrderStatus.PAID,
      subtotalCents: subtotal,
      commissionCents: commission,
      feeCents: 2450,
      totalCents: subtotal,
      paidAt: now,
      placedAt: now,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
      payments: {
        create: [{ attempt: 1, provider: "PAYSTACK", providerReference: ref, amountCents: subtotal, status: PaymentStatus.SUCCESS, channel: "card", feesCents: 2450, verifiedAt: now }]
      },
      subOrders: {
        create: [
          {
            storeId: stores[0].id,
            status: SubOrderStatus.PAID,
            subtotalCents: subASubtotal,
            commissionCents: subACommission,
            feeAllocatedCents: 1575,
            vendorNetCents: subASubtotal - subACommission,
            pickupCode: "74QK2P",
            expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
            items: { create: subAItems.map((i) => ({ productId: i.id, title: i.title, condition: i.condition, unitPriceCents: i.priceCents, quantity: 1, lineTotalCents: i.priceCents })) },
          },
          {
            storeId: stores[1].id,
            status: SubOrderStatus.PAID,
            subtotalCents: subBSubtotal,
            commissionCents: subBCommission,
            feeAllocatedCents: 875,
            vendorNetCents: subBSubtotal - subBCommission,
            pickupCode: "R9T4MX",
            expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
            items: { create: subBItems.map((i) => ({ productId: i.id, title: i.title, condition: i.condition, unitPriceCents: i.priceCents, quantity: 1, lineTotalCents: i.priceCents })) },
          },
        ],
      },
    },
    include: { subOrders: true },
  });

  for (const so of order.subOrders) {
    await prisma.ledgerEntry.createMany({
      data: [
        { storeId: so.storeId, subOrderId: so.id, type: "SALE", amountCents: so.subtotalCents, description: `Sale ${ref}` },
        { storeId: so.storeId, subOrderId: so.id, type: "COMMISSION", amountCents: -so.commissionCents, description: `Commission ${ref}` },
      ],
    });
  }

  console.log("Seeded:", { users: 4, stores: stores.length, products: createdProducts.length, order: ref, admin: admin.email });
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
