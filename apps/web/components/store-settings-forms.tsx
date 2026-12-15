"use client";

import { useActionState } from "react";
import {
  activateStoreForTestingAction,
  submitStoreForReviewAction,
  updateStoreProfileAction,
  upsertStoreBankAction,
} from "@/actions/store";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

type Store = {
  id: string; name: string; slug: string; tagline: string | null; description: string | null;
  pickupLine1: string | null; pickupLine2: string | null; pickupSuburb: string | null; pickupCity: string | null;
  pickupProvince: string | null; pickupPostalCode: string | null; pickupInstructions: string | null;
  openingHours: unknown; status: string;
  bankAccount: { bankName: string; bankCode: string; accountName: string; accountLast4: string } | null;
};

const DAYS = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
] as const;

function dayValue(openingHours: unknown, day: string): { enabled: boolean; open: string; close: string } {
  const h = (openingHours as Record<string, Array<{ open: string; close: string }>> | null) ?? {};
  const slot = Array.isArray(h[day]) && h[day][0] ? h[day][0] : null;
  return { enabled: !!slot, open: slot?.open ?? "09:00", close: slot?.close ?? "17:00" };
}

export function StoreProfileForm({ store, isOwner }: { store: Store; isOwner: boolean }) {
  const action = updateStoreProfileAction.bind(null, store.id);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="card-form">
      <h2 style={{ fontSize: 18, marginBottom: 14 }}>Store profile & pickup</h2>
      {state.message ? <div className="form-error" style={{ marginBottom: 12 }}>{state.message}</div> : null}
      <div className="grid2">
        <div className="field">
          <label htmlFor="name">Store name</label>
          <input id="name" name="name" type="text" required defaultValue={store.name} disabled={!isOwner} />
        </div>
        <div className="field">
          <label htmlFor="slug">Slug</label>
          <input id="slug" name="slug" type="text" required defaultValue={store.slug} disabled={!isOwner} />
          {state.fieldErrors?.slug ? <div className="field-error">{state.fieldErrors.slug}</div> : null}
        </div>
      </div>
      <div className="field">
        <label htmlFor="tagline">Tagline</label>
        <input id="tagline" name="tagline" type="text" defaultValue={store.tagline ?? ""} disabled={!isOwner} />
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" defaultValue={store.description ?? ""} disabled={!isOwner} />
      </div>

      <div className="grid2">
        <div className="field">
          <label htmlFor="pickupLine1">Pickup address line 1</label>
          <input id="pickupLine1" name="pickupLine1" type="text" defaultValue={store.pickupLine1 ?? ""} disabled={!isOwner} />
        </div>
        <div className="field">
          <label htmlFor="pickupLine2">Address line 2</label>
          <input id="pickupLine2" name="pickupLine2" type="text" defaultValue={store.pickupLine2 ?? ""} disabled={!isOwner} />
        </div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="pickupSuburb">Suburb</label>
          <input id="pickupSuburb" name="pickupSuburb" type="text" defaultValue={store.pickupSuburb ?? ""} disabled={!isOwner} />
        </div>
        <div className="field">
          <label htmlFor="pickupCity">City</label>
          <input id="pickupCity" name="pickupCity" type="text" defaultValue={store.pickupCity ?? ""} disabled={!isOwner} />
        </div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="pickupProvince">Province</label>
          <input id="pickupProvince" name="pickupProvince" type="text" defaultValue={store.pickupProvince ?? ""} disabled={!isOwner} />
        </div>
        <div className="field">
          <label htmlFor="pickupPostalCode">Postal code</label>
          <input id="pickupPostalCode" name="pickupPostalCode" type="text" defaultValue={store.pickupPostalCode ?? ""} disabled={!isOwner} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="pickupInstructions">Pickup instructions</label>
        <textarea id="pickupInstructions" name="pickupInstructions" defaultValue={store.pickupInstructions ?? ""} disabled={!isOwner} placeholder="Where to collect, what to bring, parking notes..." />
      </div>

      <h3 style={{ fontSize: 14, margin: "8px 0 10px", color: "var(--ink-muted)", textTransform: "uppercase", letterSpacing: ".06em" }}>Opening hours</h3>
      <div className="stack" style={{ gap: 10 }}>
        {DAYS.map(([key, label]) => {
          const v = dayValue(store.openingHours, key);
          return (
            <div key={key} className="hours-row">
              <label className="hours-day">
                <input type="checkbox" name={`${key}_enabled`} defaultChecked={v.enabled} disabled={!isOwner} /> {label}
              </label>
              <input type="time" name={`${key}_open`} defaultValue={v.open} disabled={!isOwner} />
              <span className="muted">to</span>
              <input type="time" name={`${key}_close`} defaultValue={v.close} disabled={!isOwner} />
            </div>
          );
        })}
      </div>

      {isOwner ? <div style={{ marginTop: 16 }}><SubmitButton pendingText="Saving profile...">Save profile</SubmitButton></div> : null}
    </form>
  );
}

export function StoreBankForm({ store, isOwner }: { store: Store; isOwner: boolean }) {
  const action = upsertStoreBankAction.bind(null, store.id);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="card-form">
      <h2 style={{ fontSize: 18, marginBottom: 6 }}>Bank details (for payouts)</h2>
      <p className="meta" style={{ marginBottom: 14 }}>
        Stored encrypted. {store.bankAccount ? `Current account ends in ${store.bankAccount.accountLast4}.` : "No bank account saved yet."}
      </p>
      {state.message ? <div className="form-error" style={{ marginBottom: 12 }}>{state.message}</div> : null}
      <div className="grid2">
        <div className="field">
          <label htmlFor="bankName">Bank name</label>
          <input id="bankName" name="bankName" type="text" required defaultValue={store.bankAccount?.bankName ?? ""} disabled={!isOwner} />
        </div>
        <div className="field">
          <label htmlFor="bankCode">Branch / bank code</label>
          <input id="bankCode" name="bankCode" type="text" required defaultValue={store.bankAccount?.bankCode ?? ""} disabled={!isOwner} />
        </div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="accountName">Account holder name</label>
          <input id="accountName" name="accountName" type="text" required defaultValue={store.bankAccount?.accountName ?? ""} disabled={!isOwner} />
        </div>
        <div className="field">
          <label htmlFor="accountNumber">Account number</label>
          <input id="accountNumber" name="accountNumber" type="password" required placeholder={store.bankAccount ? "Enter to replace" : ""} disabled={!isOwner} />
          <div className="help">For security, the full number is never shown back after saving.</div>
          {state.fieldErrors?.accountNumber ? <div className="field-error">{state.fieldErrors.accountNumber}</div> : null}
        </div>
      </div>
      {isOwner ? <SubmitButton pendingText="Saving bank details...">Save bank details</SubmitButton> : null}
    </form>
  );
}

export function SubmitForReviewForm({ storeId }: { storeId: string }) {
  const action = submitStoreForReviewAction.bind(null, storeId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="card-form">
      <h2 style={{ fontSize: 18, marginBottom: 6 }}>Submit for review</h2>
      <p className="meta" style={{ marginBottom: 14 }}>
        When pickup details and bank details are complete, submit your store for platform review. This marks the store as pending review.
      </p>
      {state.message ? <div className="form-error" style={{ marginBottom: 12 }}>{state.message}</div> : null}
      <label className="hours-day" style={{ marginBottom: 14 }}>
        <input type="checkbox" name="terms" required /> I accept the vendor terms, pickup policy and refund policy.
      </label>
      <SubmitButton pendingText="Submitting...">Submit store for review</SubmitButton>
    </form>
  );
}

export function ActivateStoreForm({ storeId }: { storeId: string }) {
  const action = activateStoreForTestingAction.bind(null, storeId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="card-form">
      <h2 style={{ fontSize: 18, marginBottom: 6 }}>Activate for testing</h2>
      <p className="meta" style={{ marginBottom: 14 }}>
        Public store/product pages only show <strong>ACTIVE</strong> stores. For local testing before the full admin approval flow, you can activate this store now.
      </p>
      {state.message ? <div className="form-error" style={{ marginBottom: 12 }}>{state.message}</div> : null}
      <SubmitButton pendingText="Activating..." className="btn secondary">Activate store now</SubmitButton>
    </form>
  );
}

