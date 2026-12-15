"use client";

import { useActionState } from "react";
import { addStoreMemberAction } from "@/actions/store";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

const ROLES = ["OWNER", "MANAGER", "EMPLOYEE"] as const;

export function AddMemberForm({ storeId }: { storeId: string }) {
  const action = addStoreMemberAction.bind(null, storeId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="stack" style={{ gap: 12 }}>
      {state.message ? <div className="form-error">{state.message}</div> : null}
      <div className="grid2">
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" required placeholder="person@example.com" />
          {state.fieldErrors?.email ? <div className="field-error">{state.fieldErrors.email}</div> : null}
        </div>
        <div className="field">
          <label htmlFor="role">Role</label>
          <select id="role" name="role" defaultValue="EMPLOYEE">
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          {state.fieldErrors?.role ? <div className="field-error">{state.fieldErrors.role}</div> : null}
        </div>
      </div>
      <div>
        <SubmitButton pendingText="Adding...">Add / invite member</SubmitButton>
      </div>
    </form>
  );
}
