"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { requestPasswordReset, updatePassword } from "@/lib/portal/password-actions";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert } from "@/components/studio/ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const submitClass =
  "h-11 w-full bg-[var(--color-neon)] text-base font-semibold text-[var(--color-forest)] hover:bg-[var(--color-neon-active)]";

export function ForgotPasswordForm({ expired }: { expired?: boolean }) {
  const [state, action] = useActionState(requestPasswordReset, null);
  // Controlled so the email survives React resetting the form after the action.
  const [email, setEmail] = useState("");

  return (
    <form action={action} className="space-y-5">
      {expired && !state ? <Alert tone="error">That reset link expired, was already used, or was opened in a different browser than the one you requested it from. Request a new one here.</Alert> : null}
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.notice ? <Alert tone="notice">{state.notice}</Alert> : null}
      <div className="space-y-2">
        <Label htmlFor="reset-email">Email</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="h-11 pl-10"
          />
        </div>
      </div>
      <SubmitButton className={submitClass} pendingLabel="Sending link">
        {state?.notice ? "Send another link" : "Send reset link"}
      </SubmitButton>
    </form>
  );
}

function PasswordInput({ id, name, label, autoFocus }: { id: string; name: string; label: string; autoFocus?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          autoFocus={autoFocus}
          className="h-11 px-10"
        />
        <button
          type="button"
          onClick={() => setShow((value) => !value)}
          className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, null);
  return (
    <form action={action} className="space-y-5">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <PasswordInput id="new-password" name="password" label="New password" autoFocus />
      <PasswordInput id="confirm-password" name="confirm" label="Confirm new password" />
      <p className="text-xs text-muted-foreground">8 to 72 characters.</p>
      <SubmitButton className={submitClass} pendingLabel="Saving">
        Save new password
      </SubmitButton>
    </form>
  );
}
