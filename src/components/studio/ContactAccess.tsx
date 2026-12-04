"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound, LoaderCircle } from "lucide-react";
import { grantPortalAccess } from "@/lib/portal/actions";
import type { AccessCandidate } from "@/lib/portal/access";
import type { GrantAccessState } from "@/lib/portal/types";
import { Alert } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const account = (email: string, name: string | null) => JSON.stringify({ email, name });

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard blocked: the text is still on screen to select by hand.
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : label}
    </Button>
  );
}

/** "Has access" for people who can sign in; otherwise a one-tap "Give access" that shows the new password. */
export function ContactAccessButton({
  clientId,
  email,
  name,
  hasLogin,
}: {
  clientId: string;
  email: string;
  name: string | null;
  hasLogin: boolean;
}) {
  const [state, action, pending] = useActionState<GrantAccessState, FormData>(grantPortalAccess.bind(null, clientId), null);
  const created = state?.created?.[0];
  const problem = state?.error ?? state?.skipped?.[0]?.reason;

  // The password stays on screen after the page refreshes, until the admin leaves.
  if (created) {
    return (
      <span className="flex flex-wrap items-center justify-end gap-1">
        <code className="select-all rounded-md bg-muted px-2 py-1 font-mono text-xs">{created.password}</code>
        <CopyButton text={`${created.email}\n${created.password}`} />
      </span>
    );
  }
  if (hasLogin) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <Check className="size-3" />
        Has access
      </span>
    );
  }
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="account" value={account(email, name)} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
        Give access
      </Button>
      {problem ? <span className="max-w-[16rem] text-right text-xs text-destructive">{problem}</span> : null}
    </form>
  );
}

/** Pick everyone who should sign in and create their logins in one go. */
export function BulkAccessForm({ clientId, candidates }: { clientId: string; candidates: AccessCandidate[] }) {
  const [state, action, pending] = useActionState<GrantAccessState, FormData>(grantPortalAccess.bind(null, clientId), null);
  const open = candidates.filter((candidate) => !candidate.hasLogin);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(open.map((candidate) => candidate.email)));
  const count = open.filter((candidate) => picked.has(candidate.email)).length;

  if (state?.created || state?.skipped) {
    const created = state.created ?? [];
    const loginUrl = typeof window === "undefined" ? "/login" : `${window.location.origin}/login`;
    const all = created.map((row) => `${row.name ? `${row.name} · ` : ""}${row.email}\n${row.password}`).join("\n\n");
    return (
      <div className="space-y-4">
        {created.length ? (
          <>
            <Alert tone="notice">
              {created.length === 1 ? "1 login created." : `${created.length} logins created.`} Copy the passwords now; they are not shown
              again. People sign in at {loginUrl} and can change their password with “Forgot password”.
            </Alert>
            <ul className="divide-y rounded-2xl border">
              {created.map((row) => (
                <li key={row.email} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{row.name ?? row.email}</span>
                    {row.name ? <span className="block truncate text-xs text-muted-foreground">{row.email}</span> : null}
                  </span>
                  <code className="select-all rounded-md bg-muted px-2 py-1 font-mono text-xs">{row.password}</code>
                  <CopyButton text={`${row.email}\n${row.password}`} />
                </li>
              ))}
            </ul>
            <CopyButton text={`Sign in at ${loginUrl}\n\n${all}`} label="Copy all" />
          </>
        ) : null}
        {state.skipped?.length ? (
          <div className="space-y-1 text-sm">
            <p className="font-medium">Skipped</p>
            {state.skipped.map((row) => (
              <p key={row.email} className="text-muted-foreground">
                {row.email}: {row.reason}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  if (candidates.length === 0) {
    return <p className="text-sm text-muted-foreground">No emails on this client yet. Add people or contact emails from Edit client.</p>;
  }

  return (
    <form action={action} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <ul className="divide-y rounded-2xl border">
        {candidates.map((candidate) => {
          const checked = candidate.hasLogin || picked.has(candidate.email);
          return (
            <li key={candidate.email}>
              <label className={cn("flex items-center gap-3 px-4 py-3 text-sm", candidate.hasLogin ? "opacity-60" : "cursor-pointer")}>
                <input
                  type="checkbox"
                  className="size-4"
                  checked={checked}
                  disabled={candidate.hasLogin}
                  onChange={(event) => {
                    const next = new Set(picked);
                    if (event.target.checked) next.add(candidate.email);
                    else next.delete(candidate.email);
                    setPicked(next);
                  }}
                />
                {!candidate.hasLogin && picked.has(candidate.email) ? (
                  <input type="hidden" name="account" value={account(candidate.email, candidate.name)} />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{candidate.name ?? candidate.email}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {candidate.name ? `${candidate.email} · ` : ""}
                    {candidate.detail}
                  </span>
                </span>
                {candidate.hasLogin ? <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Has access</span> : null}
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Each new login gets a random temporary password. You&apos;ll see them once after saving to pass on; people can change theirs with
        “Forgot password”.
      </p>
      <Button type="submit" disabled={pending || count === 0}>
        {pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
        {count === 0 ? "Choose people" : count === 1 ? "Create 1 login" : `Create ${count} logins`}
      </Button>
    </form>
  );
}
