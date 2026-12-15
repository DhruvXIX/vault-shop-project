import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@vault/db";
import { SiteShell } from "@/components/site-shell";
import { getSession, requireStoreMember } from "@/lib/guards";
import { StoreBankForm, StoreProfileForm, SubmitForReviewForm, ActivateStoreForm } from "@/components/store-settings-forms";

export const dynamic = "force-dynamic";

export default async function StoreSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ saved?: string; created?: string }>;
}) {
  const { storeId } = await params;
  const sp = await searchParams;
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");
  const { member } = await requireStoreMember(storeId, "EMPLOYEE");
  const isOwner = member.role === "OWNER";

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: { bankAccount: true },
  });
  if (!store) notFound();

  return (
    <SiteShell>
      <div className="breadcrumb">
        <Link href="/dashboard">Dashboard</Link> / <Link href={`/dashboard/stores/${store.id}`}>{store.name}</Link> / Settings
      </div>
      <div className="dash-head">
        <div>
          <div className="eyebrow">Store settings</div>
          <h1>{store.name}</h1>
          <p className="meta" style={{ marginTop: 8 }}>
            Status: <span className={`pill ${store.status}`}>{store.status.replaceAll("_", " ")}</span>
          </p>
        </div>
        <div className="inline">
          <Link className="btn secondary" href={`/dashboard/stores/${store.id}`}>Overview</Link>
          {isOwner ? <Link className="btn secondary" href={`/dashboard/stores/${store.id}/staff`}>Staff & roles</Link> : null}
        </div>
      </div>

      {sp.created ? <div className="notice">Store created. Your store is <strong>DRAFT</strong>, so it won&apos;t appear on the public storefront yet. Complete the details below, then activate it for testing or submit it for review.</div> : null}
      {sp.saved === "profile" ? <div className="notice">Store profile saved.</div> : null}
      {sp.saved === "bank" ? <div className="notice">Bank details saved securely.</div> : null}
      {sp.saved === "submitted" ? <div className="notice">Store submitted for review. An admin can approve it from the admin stores page.</div> : null}
      {sp.saved === "activated" ? <div className="notice">Store activated. It should now appear on the public storefront (and its active products can show in Browse).</div> : null}

      {!isOwner ? (
        <div className="notice">You can view settings, but only the store owner can change them.</div>
      ) : null}

      <StoreProfileForm
        isOwner={isOwner}
        store={{
          id: store.id,
          name: store.name,
          slug: store.slug,
          tagline: store.tagline,
          description: store.description,
          pickupLine1: store.pickupLine1,
          pickupLine2: store.pickupLine2,
          pickupSuburb: store.pickupSuburb,
          pickupCity: store.pickupCity,
          pickupProvince: store.pickupProvince,
          pickupPostalCode: store.pickupPostalCode,
          pickupInstructions: store.pickupInstructions,
          openingHours: store.openingHours,
          status: store.status,
          bankAccount: store.bankAccount ? {
            bankName: store.bankAccount.bankName,
            bankCode: store.bankAccount.bankCode,
            accountName: store.bankAccount.accountName,
            accountLast4: store.bankAccount.accountLast4,
          } : null,
        }}
      />

      <StoreBankForm
        isOwner={isOwner}
        store={{
          id: store.id,
          name: store.name,
          slug: store.slug,
          tagline: store.tagline,
          description: store.description,
          pickupLine1: store.pickupLine1,
          pickupLine2: store.pickupLine2,
          pickupSuburb: store.pickupSuburb,
          pickupCity: store.pickupCity,
          pickupProvince: store.pickupProvince,
          pickupPostalCode: store.pickupPostalCode,
          pickupInstructions: store.pickupInstructions,
          openingHours: store.openingHours,
          status: store.status,
          bankAccount: store.bankAccount ? {
            bankName: store.bankAccount.bankName,
            bankCode: store.bankAccount.bankCode,
            accountName: store.bankAccount.accountName,
            accountLast4: store.bankAccount.accountLast4,
          } : null,
        }}
      />

      {isOwner ? <SubmitForReviewForm storeId={store.id} /> : null}
      {isOwner && store.status !== "ACTIVE" ? <ActivateStoreForm storeId={store.id} /> : null}
    </SiteShell>
  );
}
