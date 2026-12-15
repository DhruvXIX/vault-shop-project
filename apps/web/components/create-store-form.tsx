"use client";

import { useActionState } from "react";
import { createStoreAction } from "@/actions/store";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

export function CreateStoreForm() {
  const [state, formAction] = useActionState(createStoreAction, initialActionState);
  return (
    <form action={formAction} className="card-form">
      {state.message ? <div className="form-error">{state.message}</div> : null}
      <div className="grid2">
        <div className="field">
          <label htmlFor="name">Store name</label>
          <input id="name" name="name" type="text" required minLength={2} maxLength={80} placeholder="Blu-Ray Bunker" />
          {state.fieldErrors?.name ? <div className="field-error">{state.fieldErrors.name}</div> : null}
        </div>
        <div className="field">
          <label htmlFor="slug">Store slug</label>
          <input id="slug" name="slug" type="text" required minLength={2} maxLength={60} placeholder="blu-ray-bunker" />
          <div className="help">Lowercase letters, numbers and hyphens. Used in your URL.</div>
          {state.fieldErrors?.slug ? <div className="field-error">{state.fieldErrors.slug}</div> : null}
        </div>
      </div>
      <div className="field">
        <label htmlFor="tagline">Tagline</label>
        <input id="tagline" name="tagline" type="text" maxLength={120} placeholder="Cult cinema, imports and out-of-print discs." />
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" maxLength={2000} placeholder="What do you sell? How do pickups work?" />
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="pickupCity">Pickup city</label>
          <input id="pickupCity" name="pickupCity" type="text" maxLength={80} placeholder="Cape Town" />
        </div>
        <div className="field">
          <label htmlFor="pickupProvince">Province</label>
          <input id="pickupProvince" name="pickupProvince" type="text" maxLength={80} placeholder="Western Cape" />
        </div>
      </div>
      <SubmitButton pendingText="Creating store...">Create store</SubmitButton>
    </form>
  );
}
