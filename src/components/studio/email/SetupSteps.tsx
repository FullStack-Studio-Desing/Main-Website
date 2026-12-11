"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Forward, KeyRound, Globe, RefreshCw, Webhook, Send, type LucideIcon } from "lucide-react";
import { setupEmailReceiving, verifyEmailDomain } from "@/lib/portal/email-actions";
import { MAILBOXES, forwardTarget } from "@/lib/email/mailboxes";
import type { ActionState } from "@/lib/portal/types";
import type { EmailSetupStatus } from "@/server/email/store";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, ToneIcon } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-7 shrink-0 text-muted-foreground"
      aria-label="Copy"
      title="Copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked: the value is on screen to select.
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}

function Step({
  icon: Icon,
  title,
  done,
  children,
}: {
  icon: LucideIcon;
  title: string;
  done: boolean;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex gap-3 px-4 py-4 sm:px-5">
      <ToneIcon icon={done ? <Check /> : <Icon />} tone={done ? "emerald" : "slate"} />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {title}
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-semibold",
              done ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
            )}
          >
            {done ? "Done" : "To do"}
          </span>
        </p>
        {children}
      </div>
    </li>
  );
}

/** Admin → Email → Setup: sending status, the receiving domain + webhook, and the DNS records to add. */
export function SetupSteps({ status }: { status: EmailSetupStatus }) {
  const router = useRouter();
  const [setupState, setupAction] = useActionState<ActionState, FormData>(setupEmailReceiving, null);
  const [checking, startCheck] = useTransition();
  const [checkMessage, setCheckMessage] = useState<{ tone: "error" | "notice"; text: string } | null>(null);

  const domain = status.domain;
  const verified = domain?.status === "verified";

  const check = () =>
    startCheck(async () => {
      const result: unknown = await verifyEmailDomain();
      const value = (result ?? {}) as { error?: string; notice?: string; status?: string };
      if (value.error) setCheckMessage({ tone: "error", text: value.error });
      else setCheckMessage({ tone: "notice", text: value.notice ?? (value.status ? `Domain status: ${value.status}.` : "Checked.") });
      router.refresh();
    });

  return (
    <div className="space-y-6">
      {!status.schema ? (
        <Alert tone="error">
          Run <code className="font-mono text-[13px]">supabase/migrations/20261204220000_admin_email.sql</code> in Supabase first.
        </Alert>
      ) : null}

      <ol className="divide-y overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none">
        <Step icon={KeyRound} title="Resend API key" done={status.apiKey}>
          <p className="text-sm text-muted-foreground">
            {status.apiKey ? "RESEND_API_KEY is set on the server." : "Add RESEND_API_KEY to the server environment, then reload."}
          </p>
        </Step>

        <Step icon={Send} title="Sending from Tech, Sales, and Info" done={status.apiKey}>
          <p className="text-sm text-muted-foreground">
            Works with the verified fullstackstudiodesign.com domain: {MAILBOXES.map((box) => box.address).join(", ")}.
          </p>
        </Step>

        <Step icon={Globe} title={`Receiving domain (${status.replyDomain})`} done={Boolean(domain)}>
          <p className="text-sm text-muted-foreground">
            Replies go to an address on this subdomain, which Resend receives. Your Hostinger mailboxes are not affected.
          </p>
          {setupState?.error ? <Alert tone="error">{setupState.error}</Alert> : null}
          {setupState?.notice ? <Alert tone="notice">{setupState.notice}</Alert> : null}
          {!domain || !status.webhook ? (
            <form action={setupAction}>
              <SubmitButton pendingLabel="Setting up">{domain ? "Finish setup" : "Set up receiving"}</SubmitButton>
            </form>
          ) : null}
        </Step>

        <Step icon={Globe} title="DNS records" done={verified}>
          {domain ? (
            <>
              <p className="text-sm text-muted-foreground">
                Add these in Hostinger → Domains → DNS for fullstackstudiodesign.com, then check. DNS can take a few minutes to an hour.
              </p>
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full min-w-[34rem] text-left text-xs">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Name</th>
                      <th className="px-3 py-2 font-medium">Value</th>
                      <th className="px-3 py-2 font-medium">Priority</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {domain.records.map((record, index) => (
                      <tr key={`${record.type}-${record.name}-${index}`}>
                        <td className="px-3 py-2 font-semibold">{record.type}</td>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-1 font-mono">
                            <span className="break-all">{record.name}</span>
                            <CopyValue value={record.name} />
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-1 font-mono">
                            <span className="max-w-[18rem] break-all">{record.value}</span>
                            <CopyValue value={record.value} />
                          </span>
                        </td>
                        <td className="px-3 py-2 tabular-nums">{record.priority ?? "—"}</td>
                        <td className="px-3 py-2 capitalize">{record.status?.replace(/_/g, " ") ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" size="sm" onClick={check} disabled={checking}>
                  <RefreshCw className={checking ? "animate-spin" : undefined} />
                  Check DNS
                </Button>
                <span className="text-xs text-muted-foreground">Domain status: {domain.status.replace(/_/g, " ")}</span>
              </div>
              {checkMessage ? <Alert tone={checkMessage.tone}>{checkMessage.text}</Alert> : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Set up receiving first to get the records.</p>
          )}
        </Step>

        <Step icon={Webhook} title="Webhook" done={Boolean(status.webhook)}>
          <p className="text-sm text-muted-foreground">
            {status.webhook
              ? "Resend tells the site about new replies and delivery updates (delivered, opened, bounced)."
              : "Created with the receiving setup above."}
          </p>
        </Step>

        <Step icon={Forward} title="Forward Tech, Sales, and Info at Hostinger" done={false}>
          <p className="text-sm text-muted-foreground">
            Root MX stays at Hostinger, so mail to tech@ / sales@ / info@ never reaches this CRM unless you forward each
            mailbox onto the reply subdomain. If only Sales shows up here, Tech and Info are missing those forwards.
          </p>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[28rem] text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Hostinger mailbox</th>
                  <th className="px-3 py-2 font-medium">Forward to</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {MAILBOXES.map((box) => {
                  const target = forwardTarget(box.id);
                  return (
                    <tr key={box.id}>
                      <td className="px-3 py-2">
                        <span className="flex items-center gap-1 font-mono">
                          <span className="break-all">{box.address}</span>
                          <CopyValue value={box.address} />
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="flex items-center gap-1 font-mono">
                          <span className="break-all">{target}</span>
                          <CopyValue value={target} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground">
            In Hostinger → Emails → each mailbox → Forwarders, add the matching target above (keep a copy in Hostinger if
            you still want webmail). Replies to CRM-sent mail already use the reply subdomain and do not need a forward.
          </p>
        </Step>
      </ol>
    </div>
  );
}
