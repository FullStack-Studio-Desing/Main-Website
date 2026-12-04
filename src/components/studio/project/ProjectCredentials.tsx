"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Eye, EyeOff, KeyRound, LoaderCircle, Lock, Pencil } from "lucide-react";
import { deleteProjectCredential, revealProjectCredential, saveProjectCredential } from "@/lib/portal/credential-actions";
import type { ActionState } from "@/lib/portal/types";
import type { CredentialsResult, ProjectCredential } from "@/server/vault/credentials";
import { ConfirmForm } from "@/components/studio/ConfirmForm";
import { FormDialog } from "@/components/studio/FormDialog";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, EmptyState, Field, ToneIcon } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const HIDE_AFTER_MS = 30_000;

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Small copy button that confirms with a check. */
function CopyIcon({ label, getText }: { label: string; getText: () => Promise<string | null> | string | null }) {
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-8 text-muted-foreground"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const text = await getText();
          if (text && (await copy(text))) {
            setDone(true);
            window.setTimeout(() => setDone(false), 1500);
          }
        })
      }
    >
      {pending ? <LoaderCircle className="animate-spin" /> : done ? <Check /> : <Copy />}
    </Button>
  );
}

/** Website + username + password the studio keeps for this project. Admin only; passwords load on demand. */
export function ProjectCredentials({ projectId, result }: { projectId: string; result: CredentialsResult }) {
  if (result.status !== "ready") {
    return (
      <Alert tone="notice">
        {result.status === "no_key" ? (
          <>
            Saved logins need an encryption key. Add <code className="font-mono text-[13px]">CREDENTIALS_KEY</code> (a long random
            string) to the server environment, then reload.
          </>
        ) : result.status === "schema" ? (
          <>
            Run <code className="font-mono text-[13px]">supabase/migrations/20261204150000_project_credentials.sql</code> in Supabase to
            turn on saved logins.
          </>
        ) : (
          "Saved logins aren't available right now."
        )}
      </Alert>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">Logins</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="size-3.5" />
            Website access for this project. Encrypted, and only studio admins can see them.
          </p>
        </div>
        <FormDialog key={result.items.length} trigger="Add login" title="Add login" description="Save a website login for this project." size="sm">
          <CredentialForm projectId={projectId} credential={null} />
        </FormDialog>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          icon={<KeyRound />}
          title="No logins saved yet"
          description="Hosting, domain, WordPress, Google, social accounts: keep each one here so the team can always get in."
        />
      ) : (
        <div className="divide-y overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none">
          {result.items.map((item) => (
            <CredentialRow key={item.id} projectId={projectId} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

function CredentialRow({ projectId, item }: { projectId: string; item: ProjectCredential }) {
  const [secret, setSecret] = useState<{ password: string | null; notes: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Revealed passwords hide again on their own.
  useEffect(() => {
    if (!secret) return;
    const timer = window.setTimeout(() => setSecret(null), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [secret]);

  const load = async () => {
    const result = await revealProjectCredential(projectId, item.id);
    if ("error" in result) {
      setError(result.error);
      return null;
    }
    setError(null);
    return result;
  };
  const host = item.url ? item.url.replace(/^https?:\/\//, "").replace(/\/$/, "") : null;

  return (
    <div className="space-y-3 px-5 py-4">
      <div className="flex items-start gap-3">
        <ToneIcon icon={<KeyRound />} tone="violet" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{item.label}</p>
          {item.url ? (
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              <span className="truncate">{host}</span>
              <ExternalLink className="size-3 shrink-0" />
            </a>
          ) : (
            <p className="text-xs text-muted-foreground">No website</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <FormDialog
            trigger=""
            title="Edit login"
            description={item.label}
            variant="ghost"
            size="icon"
            icon={<Pencil aria-label={`Edit ${item.label}`} />}
            triggerClassName="size-8 text-muted-foreground"
          >
            <CredentialForm projectId={projectId} credential={item} />
          </FormDialog>
          <ConfirmForm
            action={deleteProjectCredential.bind(null, projectId, item.id)}
            message={`Delete the saved login “${item.label}”? The password can't be recovered.`}
            label="Delete"
          />
        </div>
      </div>

      <dl className="grid gap-2 sm:grid-cols-2">
        <div className="flex min-w-0 items-center gap-2 rounded-xl bg-muted/50 py-1 pl-3 pr-1">
          <dt className="w-[4.5rem] shrink-0 text-xs text-muted-foreground">Username</dt>
          <dd className="min-w-0 flex-1 truncate font-mono text-sm">{item.username || "—"}</dd>
          {item.username ? <CopyIcon label="Copy username" getText={() => item.username} /> : null}
        </div>
        <div className="flex min-w-0 items-center gap-2 rounded-xl bg-muted/50 py-1 pl-3 pr-1">
          <dt className="w-[4.5rem] shrink-0 text-xs text-muted-foreground">Password</dt>
          <dd className="min-w-0 flex-1 truncate font-mono text-sm">
            {!item.hasPassword ? "—" : secret?.password != null ? <span className="select-all">{secret.password}</span> : "••••••••••"}
          </dd>
          {item.hasPassword ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground"
                aria-label={secret ? "Hide password" : "Show password"}
                title={secret ? "Hide password" : "Show password"}
                disabled={pending}
                onClick={() => (secret ? setSecret(null) : startTransition(async () => setSecret(await load())))}
              >
                {pending ? <LoaderCircle className="animate-spin" /> : secret ? <EyeOff /> : <Eye />}
              </Button>
              <CopyIcon label="Copy password" getText={async () => secret?.password ?? (await load())?.password ?? null} />
            </>
          ) : null}
        </div>
      </dl>

      {secret?.notes ? <p className="whitespace-pre-wrap rounded-xl bg-muted/50 px-3 py-2 text-sm">{secret.notes}</p> : null}
      {!secret && item.hasNotes ? <p className="text-xs text-muted-foreground">Has notes · show the password to see them.</p> : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function CredentialForm({ projectId, credential }: { projectId: string; credential: ProjectCredential | null }) {
  const [state, action] = useActionState<ActionState, FormData>(
    saveProjectCredential.bind(null, projectId, credential?.id ?? null),
    null,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.notice ? <Alert tone="notice">{state.notice}</Alert> : null}
      <Field label="Name">
        <Input name="label" required maxLength={120} defaultValue={credential?.label ?? ""} placeholder="WordPress admin, GoDaddy, Google Ads…" />
      </Field>
      <Field label="Website" hint="Where you sign in.">
        <Input name="url" maxLength={500} defaultValue={credential?.url ?? ""} placeholder="example.com/wp-admin" autoComplete="off" />
      </Field>
      <Field label="Username or email">
        <Input name="username" maxLength={200} defaultValue={credential?.username ?? ""} autoComplete="off" spellCheck={false} />
      </Field>
      <Field label="Password" hint={credential?.hasPassword ? "Leave blank to keep the saved password." : undefined}>
        <div className="flex gap-2">
          <Input
            name="password"
            type={showPassword ? "text" : "password"}
            maxLength={1000}
            autoComplete="new-password"
            spellCheck={false}
            placeholder={credential?.hasPassword ? "••••••••••" : ""}
          />
          <Button type="button" variant="outline" size="icon" aria-label={showPassword ? "Hide" : "Show"} onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </Field>
      <Field label="Notes" hint={credential?.hasNotes ? "Saved notes are kept unless you type new ones." : "2FA phone, recovery codes, who owns the account…"}>
        <Textarea name="notes" rows={3} maxLength={4000} />
      </Field>
      {credential?.hasNotes ? (
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" name="clear_notes" className="size-4" />
          Remove the saved notes
        </label>
      ) : null}
      <SubmitButton pendingLabel="Saving">{credential ? "Save changes" : "Save login"}</SubmitButton>
    </form>
  );
}
