"use client";

import { useActionState } from "react";
import { removeStoreMemberAction, revokeInvitationAction, updateMemberRoleAction } from "@/actions/store";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

const ROLES = ["OWNER", "MANAGER", "EMPLOYEE"] as const;

export function MemberRoleForm({
  storeId,
  memberId,
  email,
  defaultRole,
  disabled,
}: {
  storeId: string;
  memberId: string;
  email: string;
  defaultRole: string;
  disabled?: boolean;
}) {
  const action = updateMemberRoleAction.bind(null, storeId, memberId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction}>
      <div className="inline">
        <select name="role" defaultValue={defaultRole} aria-label={`Role for ${email}`} disabled={disabled}>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <SubmitButton pendingText="Saving..." className="btn secondary">Save</SubmitButton>
      </div>
      {state.message ? <div className="field-error" style={{ marginTop: 6 }}>{state.message}</div> : null}
    </form>
  );
}

export function RemoveMemberForm({ storeId, memberId, disabled }: { storeId: string; memberId: string; disabled?: boolean }) {
  const action = removeStoreMemberAction.bind(null, storeId, memberId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction}>
      <SubmitButton pendingText="Removing..." className="btn secondary" disabled={disabled}>Remove</SubmitButton>
      {state.message ? <div className="field-error" style={{ marginTop: 6 }}>{state.message}</div> : null}
    </form>
  );
}

export function RevokeInviteForm({ storeId, invitationId }: { storeId: string; invitationId: string }) {
  const action = revokeInvitationAction.bind(null, storeId, invitationId);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction}>
      <div className="inline">
        <SubmitButton pendingText="Revoking..." className="btn secondary">Revoke</SubmitButton>
        {state.message ? <span className="field-error">{state.message}</span> : null}
      </div>
    </form>
  );
}