"use client";

import { useActionState } from "react";
import type { ActionState, PortalLogin } from "@/lib/portal/types";
import { EmailLoginButton } from "@/components/studio/ContactAccess";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field } from "@/components/studio/ui";
import { Input } from "@/components/ui/input";

export function AccessForm({
  clientId,
  action,
  login,
  defaultEmail,
  defaultName,
}: {
  /** Enables "Email login" next to a generated password. */
  clientId?: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  login: PortalLogin | null;
  defaultEmail?: string;
  defaultName?: string;
}) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.notice ? <Alert tone="notice">{state.notice}</Alert> : null}
      {state?.password ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 select-all break-all rounded-md border border-border bg-muted px-3 py-2.5 font-mono text-sm text-foreground">
            {state.password}
          </p>
          {clientId && state.email ? (
            <EmailLoginButton key={state.password} clientId={clientId} email={state.email} password={state.password} />
          ) : null}
        </div>
      ) : null}
      {!login ? (
        <Field label="Name" hint="Optional. Shown in the portal as this person’s display name.">
          <Input
            name="full_name"
            type="text"
            autoComplete="name"
            maxLength={120}
            defaultValue={defaultName}
          />
        </Field>
      ) : null}
      <Field label="Login email">
        <Input
          name="email"
          type="email"
          required
          readOnly={Boolean(login)}
          defaultValue={login?.email ?? defaultEmail ?? ""}
        />
      </Field>
      <Field
        label="Password"
        hint={
          login
            ? "Leave this blank to generate a new one."
            : "Leave this blank to generate a temporary password."
        }
      >
        <Input
          name="password"
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={72}
        />
      </Field>
      <SubmitButton pendingLabel="Saving">
        {login ? "Update password" : "Create login"}
      </SubmitButton>
    </form>
  );
}
