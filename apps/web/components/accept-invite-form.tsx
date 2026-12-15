"use client";

import { useActionState } from "react";
import { acceptInvitationAction } from "@/actions/store";
import { initialActionState } from "@/lib/action-state";
import { SubmitButton } from "@/components/submit-button";

export function AcceptInviteForm({ token }: { token: string }) {
  const action = acceptInvitationAction.bind(null, token);
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} style={{ marginTop: 20 }}>
      {state.message ? <div className="form-error" style={{ marginBottom: 12 }}>{state.message}</div> : null}
      <div className="inline">
        <SubmitButton pendingText="Accepting...">Accept invitation</SubmitButton>
        <a className="btn secondary" href="/dashboard">Not now</a>
      </div>
    </form>
  );
}