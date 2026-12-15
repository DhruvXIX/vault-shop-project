"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProductAction } from "@/actions/product";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";
import { ImageUploader } from "@/components/image-uploader";

const CONDITIONS = ["NEW", "LIKE_NEW", "VERY_GOOD", "GOOD", "ACCEPTABLE"] as const;
const STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;

export function ProductForm({
  action,
  categories,
  storeId,
  initial,
  mode,
}: {
  action: (prev: any, formData: FormData) => Promise<any>;
  categories: { id: string; name: string }[];
  storeId: string;
  initial?: {
    title: string; categoryId: string; condition: string; priceCents: number; quantity: number;
    description: string; slug: string; status: string; images?: { key: string; alt: string; url: string; preview: string }[];
  };
  mode: "create" | "edit";
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="card-form">
      {state.message ? <div className="form-error">{state.message}</div> : null}
      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" name="title" type="text" required maxLength={160} defaultValue={initial?.title ?? ""} placeholder="Alien (4K UHD)" />
        {state.fieldErrors?.title ? <div className="field-error">{state.fieldErrors.title}</div> : null}
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="categoryId">Category</label>
          <select id="categoryId" name="categoryId" required defaultValue={initial?.categoryId ?? ""}>
            <option value="" disabled>Select a category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {state.fieldErrors?.categoryId ? <div className="field-error">{state.fieldErrors.categoryId}</div> : null}
        </div>
        <div className="field">
          <label htmlFor="condition">Condition</label>
          <select id="condition" name="condition" defaultValue={initial?.condition ?? "GOOD"}>
            {CONDITIONS.map((c) => <option key={c} value={c}>{c.replaceAll("_", " ")}</option>)}
          </select>
        </div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="priceRand">Price (R)</label>
          <input id="priceRand" name="priceRand" type="number" min="1" step="0.01" required defaultValue={initial ? (initial.priceCents / 100).toFixed(2) : ""} placeholder="350.00" />
          {state.fieldErrors?.priceRand ? <div className="field-error">{state.fieldErrors.priceRand}</div> : null}
        </div>
        <div className="field">
          <label htmlFor="quantity">Stock quantity {mode === "edit" ? "(on hand)" : ""}</label>
          <input id="quantity" name="quantity" type="number" min="0" step="1" defaultValue={initial?.quantity ?? 1} required />
        </div>
      </div>
      <div className="field">
        <label htmlFor="description">Description / condition notes</label>
        <textarea id="description" name="description" maxLength={4000} defaultValue={initial?.description ?? ""} placeholder="Edition, condition notes, what's included..." />
      </div>
      <ImageUploader storeId={storeId} initial={initial?.images ?? []} />
      <div className="field">
        <label htmlFor="imageUrl">Or add an image by URL (optional)</label>
        <input id="imageUrl" name="imageUrl" type="url" placeholder="https://..." />
        <div className="help">A direct link to a JPG/PNG/WebP image. Uploaded images above take priority.</div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="slug">Slug {mode === "create" ? "(optional)" : ""}</label>
          <input id="slug" name="slug" type="text" defaultValue={initial?.slug ?? ""} required={mode === "edit"} placeholder="alien-4k-uhd" />
          {state.fieldErrors?.slug ? <div className="field-error">{state.fieldErrors.slug}</div> : null}
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={initial?.status ?? "ACTIVE"}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="inline">
        <SubmitButton pendingText={mode === "create" ? "Creating..." : "Saving..."}>{mode === "create" ? "Create product" : "Save changes"}</SubmitButton>
        <Link className="btn secondary" href={`/dashboard/stores/${storeId}/products`}>Cancel</Link>
      </div>
    </form>
  );
}

