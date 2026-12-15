import { redirect } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { getSession } from "@/lib/guards";
import { CreateStoreForm } from "@/components/create-store-form";

export const dynamic = "force-dynamic";

export default async function NewStorePage() {
  const session = await getSession();
  if (!session?.user) redirect("/sign-in?next=/dashboard/stores/new");

  return (
    <SiteShell>
      <div className="page-head">
        <div className="eyebrow">New store</div>
        <h1>Open your shop</h1>
        <p>Start with the basics. Your store starts as a draft. After adding pickup/bank details, submit it for review and an admin can activate it.</p>
      </div>
      <CreateStoreForm />
    </SiteShell>
  );
}
