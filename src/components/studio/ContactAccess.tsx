"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, LoaderCircle, Mail } from "lucide-react";
import { grantPortalAccess, revealPortalPassword, sendPortalLogin } from "@/lib/portal/actions";
import type { AccessCandidate } from "@/lib/portal/access";
import type { GrantAccessState } from "@/lib/portal/types";
import type { TempPasswordStatus } from "@/server/vault/temp-passwords";
import { Alert } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";

const account = (email: string, name: string | null, reset = false) => JSON.stringify({ email, name, reset });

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

type SendStatus = "idle" | "sending" | "sent" | { error: string };

/** Sends one person their sign-in link, email, and temporary password. */
export function EmailLoginButton({
  clientId,
  email,
  password,
  status: controlled,
  onStatus,
}: {
  clientId: string;
  email: string;
  password: string;
  /** Lets "Email all" drive each row's state. */
  status?: SendStatus;
  onStatus?: (status: SendStatus) => void;
}) {
  const [own, setOwn] = useState<SendStatus>("idle");
  const status = controlled ?? own;
  const setStatus = onStatus ?? setOwn;
  const [, startTransition] = useTransition();
  const sent = status === "sent";
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        type="button"
        variant={sent ? "ghost" : "outline"}
        size="sm"
        disabled={status === "sending" || sent}
        onClick={() =>
          startTransition(async () => {
            setStatus("sending");
            const result = await sendPortalLogin(clientId, email, { password });
            setStatus("ok" in result ? "sent" : { error: result.error });
          })
        }
      >
        {status === "sending" ? <LoaderCircle className="animate-spin" /> : sent ? <Check /> : <Mail />}
        {sent ? "Emailed" : status === "sending" ? "Sending" : "Email login"}
      </Button>
      {typeof status === "object" ? <span className="text-xs text-destructive">{status.error}</span> : null}
    </span>
  );
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/**
 * For someone who already has a login: their saved temporary password (show / copy) and
 * Send login. With no saved password (they set their own), Send login offers a new one.
 */
export function LoginTools({
  clientId,
  email,
  saved,
}: {
  clientId: string;
  email: string;
  /** Saved temporary password info; null when they set their own or saving isn't set up. */
  saved: TempPasswordStatus | null;
}) {
  const [password, setPassword] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "confirm" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [revealing, startReveal] = useTransition();
  const [, startSend] = useTransition();

  const reveal = () =>
    startReveal(async () => {
      const result = await revealPortalPassword(clientId, email);
      if ("error" in result) setError(result.error);
      else {
        setError(null);
        setPassword(result.password);
      }
    });
  const send = (reset: boolean) =>
    startSend(async () => {
      setStatus("sending");
      const result = await sendPortalLogin(clientId, email, { reset });
      if ("ok" in result) {
        setStatus("sent");
        setError(null);
      } else if (result.needsReset) {
        setStatus("confirm");
      } else {
        setStatus("idle");
        setError(result.error);
      }
    });

  return (
    <span className="flex flex-col items-end gap-1">
      <span className="flex flex-wrap items-center justify-end gap-1">
        {saved ? (
          <span className="inline-flex items-center rounded-md bg-muted pl-2 text-xs">
            <code className="select-all font-mono">{password ?? "••••••••"}</code>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground"
              aria-label={password ? "Hide password" : "Show password"}
              title={password ? "Hide password" : "Show temporary password"}
              disabled={revealing}
              onClick={() => (password ? setPassword(null) : reveal())}
            >
              {revealing ? <LoaderCircle className="animate-spin" /> : password ? <EyeOff /> : <Eye />}
            </Button>
            {password ? <CopyIconButton text={`${email}\n${password}`} /> : null}
          </span>
        ) : null}
        {status === "confirm" ? (
          <>
            <Button type="button" size="sm" onClick={() => send(true)}>
              Send a new password
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setStatus("idle")}>
              Cancel
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant={status === "sent" ? "ghost" : "outline"}
            size="sm"
            disabled={status === "sending" || status === "sent"}
            onClick={() => (saved ? send(false) : setStatus("confirm"))}
          >
            {status === "sending" ? <LoaderCircle className="animate-spin" /> : status === "sent" ? <Check /> : <Mail />}
            {status === "sent" ? "Sent" : status === "sending" ? "Sending" : "Send login"}
          </Button>
        )}
      </span>
      <span className="text-right text-xs text-muted-foreground">
        {status === "confirm"
          ? "They chose their own password. Sending replaces it with a new temporary one."
          : saved
            ? `Temporary password${saved.emailedAt ? ` · emailed ${shortDate(saved.emailedAt)}` : " · not emailed yet"}`
            : "Has access · uses their own password"}
      </span>
      {error ? <span className="max-w-[18rem] text-right text-xs text-destructive">{error}</span> : null}
    </span>
  );
}

function CopyIconButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-7 text-muted-foreground"
      aria-label="Copy email and password"
      title="Copy email and password"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked: the password is on screen to select.
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}

/** Login tools for people who can sign in; otherwise a one-tap "Give access" that shows the new password. */
export function ContactAccessButton({
  clientId,
  email,
  name,
  hasLogin,
  saved = null,
}: {
  clientId: string;
  email: string;
  name: string | null;
  hasLogin: boolean;
  saved?: TempPasswordStatus | null;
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
        <EmailLoginButton clientId={clientId} email={created.email} password={created.password} />
      </span>
    );
  }
  if (hasLogin) return <LoginTools clientId={clientId} email={email} saved={saved} />;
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

/** Pick everyone who should sign in and create their logins in one go; existing logins can get a new password. */
export function BulkAccessForm({ clientId, candidates }: { clientId: string; candidates: AccessCandidate[] }) {
  const [state, action, pending] = useActionState<GrantAccessState, FormData>(grantPortalAccess.bind(null, clientId), null);
  const [sends, setSends] = useState<Record<string, SendStatus>>({});
  const [sendingAll, startSendingAll] = useTransition();
  const open = candidates.filter((candidate) => !candidate.hasLogin);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(open.map((candidate) => candidate.email)));
  const creating = open.filter((candidate) => picked.has(candidate.email)).length;
  const resetting = candidates.filter((candidate) => candidate.hasLogin && picked.has(candidate.email)).length;
  const count = creating + resetting;
  const submitLabel =
    count === 0
      ? "Choose people"
      : [
          creating ? `Create ${creating} login${creating === 1 ? "" : "s"}` : null,
          resetting ? `${creating ? "reset" : "Reset"} ${resetting} password${resetting === 1 ? "" : "s"}` : null,
        ]
          .filter(Boolean)
          .join(", ");

  if (state?.created || state?.skipped) {
    const created = state.created ?? [];
    const loginUrl = typeof window === "undefined" ? "/login" : `${window.location.origin}/login`;
    const all = created.map((row) => `${row.name ? `${row.name} · ` : ""}${row.email}\n${row.password}`).join("\n\n");
    return (
      <div className="space-y-4">
        {created.length ? (
          <>
            <Alert tone="notice">
              {created.length === 1 ? "1 password ready." : `${created.length} passwords ready.`} Email or copy them now. Until someone sets their
              own, their temporary password stays on the client page to show or send again. People sign in at {loginUrl} and can change their password with “Forgot password”.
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
                  <EmailLoginButton
                    clientId={clientId}
                    email={row.email}
                    password={row.password}
                    status={sends[row.email] ?? "idle"}
                    onStatus={(status) => setSends((current) => ({ ...current, [row.email]: status }))}
                  />
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              {created.length > 1 ? (
                <Button
                  type="button"
                  disabled={sendingAll || created.every((row) => sends[row.email] === "sent")}
                  onClick={() =>
                    startSendingAll(async () => {
                      // One at a time: keeps within the email provider's rate limit.
                      for (const row of created) {
                        if (sends[row.email] === "sent") continue;
                        setSends((current) => ({ ...current, [row.email]: "sending" }));
                        const result = await sendPortalLogin(clientId, row.email, { password: row.password });
                        setSends((current) => ({ ...current, [row.email]: "ok" in result ? "sent" : { error: result.error } }));
                      }
                    })
                  }
                >
                  {sendingAll ? <LoaderCircle className="animate-spin" /> : <Mail />}
                  {created.every((row) => sends[row.email] === "sent") ? "All emailed" : `Email all ${created.length}`}
                </Button>
              ) : null}
              <CopyButton text={`Sign in at ${loginUrl}\n\n${all}`} label="Copy all" />
            </div>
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
          const checked = picked.has(candidate.email);
          return (
            <li key={candidate.email}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={checked}
                  onChange={(event) => {
                    const next = new Set(picked);
                    if (event.target.checked) next.add(candidate.email);
                    else next.delete(candidate.email);
                    setPicked(next);
                  }}
                />
                {checked ? (
                  <input type="hidden" name="account" value={account(candidate.email, candidate.name, candidate.hasLogin)} />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{candidate.name ?? candidate.email}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {candidate.name ? `${candidate.email} · ` : ""}
                    {candidate.detail}
                  </span>
                </span>
                {candidate.hasLogin ? (
                  <span className="shrink-0 text-right text-xs">
                    <span className="block font-medium text-emerald-600 dark:text-emerald-400">Has access</span>
                    {checked ? <span className="block text-muted-foreground">New password</span> : null}
                  </span>
                ) : null}
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        New logins get a random temporary password. Tick someone who already has access to give them a new one (their old password
        stops working). Temporary passwords stay on the client page until people set their own with “Forgot password”.
      </p>
      <Button type="submit" disabled={pending || count === 0}>
        {pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
        {submitLabel}
      </Button>
    </form>
  );
}
