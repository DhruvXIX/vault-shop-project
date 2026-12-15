"use client";

import { useActionState } from "react";
import { setStoreStatusAction } from "@/actions/admin";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

const STATUSES = ["DRAFT", "PENDING_REVIEW", "ACTIVE", "SUSPENDED", "CLOSED"] as const;

export function AdminStoreStatusForm({ storeId, currentStatus, storeName }: { storeId: string; currentStatus: string; storeName: string }) {
  const action = setStoreStatusAction.bind(null, storeId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="inline">
      <select name="status" defaultValue={currentStatus} aria-label={`Status for ${storeName}`}>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
        ))}
      </select>
      <SubmitButton pendingText="Saving..." className="btn secondary">Save</SubmitButton>
      {state.message ? <span className="field-error">{state.message}</span> : null}
    </form>
  );
}