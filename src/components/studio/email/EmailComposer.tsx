"use client";

import { useActionState, useEffect, useId, useMemo, useState } from "react";
import { Eye, Palette, PenLine, Type } from "lucide-react";
import { sendEmail } from "@/lib/portal/email-actions";
import { MAILBOXES, buildEmailHtml, type EmailStyle, type Mailbox } from "@/lib/email/mailboxes";
import type { ActionState } from "@/lib/portal/types";
import { EmailHtmlFrame } from "@/components/studio/email/EmailHtmlFrame";
import { RichTextEditor } from "@/components/studio/email/RichTextEditor";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field } from "@/components/studio/ui";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SendState = (ActionState & { threadId?: string }) | null;

/** Segmented control: a row of pill buttons, one active. */
function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  hideDetailOnPhone = false,
}: {
  value: T;
  options: { id: T; label: string; detail?: string; icon?: React.ReactNode }[];
  onChange: (value: T) => void;
  label: string;
  /** Long details (email addresses) don't fit three across on a phone. */
  hideDetailOnPhone?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("grid gap-1.5 sm:flex sm:flex-wrap", options.length === 3 ? "grid-cols-3" : "grid-cols-2")}
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.id)}
            className={cn(
              "flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
              active ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted/60",
            )}
          >
            {option.icon}
            <span className="min-w-0">
              <span className={cn("block font-semibold", active && "text-foreground")}>{option.label}</span>
              {option.detail ? (
                <span className={cn("block truncate text-xs text-muted-foreground", hideDetailOnPhone && "hidden sm:block")}>{option.detail}</span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * New email or a reply in a thread: sender mailbox, recipients, plain or branded style,
 * rich text body, live preview of exactly what goes out.
 */
export function EmailComposer({
  threadId,
  defaultMailbox = "info",
  defaultTo = "",
  defaultCc = "",
  defaultSubject = "",
  reply = false,
}: {
  threadId?: string;
  defaultMailbox?: Mailbox;
  defaultTo?: string;
  defaultCc?: string;
  defaultSubject?: string;
  /** Compact reply mode inside a thread: no subject field. */
  reply?: boolean;
}) {
  const [state, action] = useActionState<SendState, FormData>(sendEmail, null);
  const [mailbox, setMailbox] = useState<Mailbox>(defaultMailbox);
  const [style, setStyle] = useState<EmailStyle>("plain");
  const [showCc, setShowCc] = useState(Boolean(defaultCc));
  const [headline, setHeadline] = useState("");
  const [buttonLabel, setButtonLabel] = useState("");
  const [buttonUrl, setButtonUrl] = useState("");
  const [body, setBody] = useState("");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [resetKey, setResetKey] = useState(0);
  const idPrefix = useId();

  // A sent reply clears the editor so the next one starts fresh.
  useEffect(() => {
    if (!state?.notice || !reply) return;
    setResetKey((key) => key + 1);
    setBody("");
    setTab("write");
  }, [state, reply]);

  const preview = useMemo(
    () => buildEmailHtml({ style, bodyHtml: body || "<p></p>", headline, buttonLabel, buttonUrl }).html,
    [style, body, headline, buttonLabel, buttonUrl],
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.notice ? <Alert tone="notice">{state.notice}</Alert> : null}

      <Field label="From">
        <Segmented
          label="Send from"
          hideDetailOnPhone
          value={mailbox}
          onChange={setMailbox}
          options={MAILBOXES.map((box) => ({ id: box.id, label: box.label, detail: box.address }))}
        />
      </Field>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${idPrefix}-to`}>To</Label>
          {!showCc ? (
            <button type="button" className="text-xs font-semibold text-muted-foreground hover:text-foreground" onClick={() => setShowCc(true)}>
              Add Cc
            </button>
          ) : null}
        </div>
        <Input
          id={`${idPrefix}-to`}
          name="to"
          defaultValue={defaultTo}
          placeholder="name@company.com"
          autoComplete="off"
          spellCheck={false}
          required
        />
        {!reply ? <p className="text-sm text-muted-foreground">Separate several addresses with commas.</p> : null}
      </div>
      {showCc ? (
        <Field label="Cc">
          <Input name="cc" defaultValue={defaultCc} placeholder="name@company.com" autoComplete="off" spellCheck={false} />
        </Field>
      ) : null}

      {!reply ? (
        <Field label="Subject">
          <Input name="subject" defaultValue={defaultSubject} maxLength={200} required />
        </Field>
      ) : null}

      <Field label="Style">
        <Segmented
          label="Email style"
          value={style}
          onChange={setStyle}
          options={[
            { id: "plain", label: "Plain", detail: "Like a normal email", icon: <Type className="size-4 shrink-0" /> },
            { id: "branded", label: "Branded", detail: "FullStack Studio design", icon: <Palette className="size-4 shrink-0" /> },
          ]}
        />
      </Field>

      {style === "branded" ? (
        <div className="grid gap-4 rounded-2xl border bg-muted/30 p-4 sm:grid-cols-2">
          <Field label="Headline" className="sm:col-span-2" hint="Big title at the top of the email. Optional.">
            <Input name="headline" value={headline} onChange={(event) => setHeadline(event.target.value)} maxLength={140} />
          </Field>
          <Field label="Button text (optional)">
            <Input name="button_label" value={buttonLabel} onChange={(event) => setButtonLabel(event.target.value)} maxLength={60} placeholder="View proposal" />
          </Field>
          <Field label="Button link">
            <Input
              name="button_url"
              type="url"
              value={buttonUrl}
              onChange={(event) => setButtonUrl(event.target.value)}
              placeholder="https://"
              autoComplete="off"
            />
          </Field>
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Message</span>
          <div className="inline-flex rounded-full bg-muted p-0.5">
            {(
              [
                { id: "write", label: "Write", icon: PenLine },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-pressed={tab === item.id}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  tab === item.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {/* The editor stays mounted while previewing so nothing typed is lost. */}
        <div className={tab === "write" ? undefined : "hidden"}>
          <RichTextEditor onChange={setBody} resetKey={resetKey} minHeight={reply ? 140 : 240} />
        </div>
        {tab === "preview" ? (
          <div className="overflow-hidden rounded-xl border bg-white p-2">
            <EmailHtmlFrame html={preview} title="Email preview" minHeight={reply ? 160 : 260} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Sends from {MAILBOXES.find((box) => box.id === mailbox)?.address}. Replies come back to this inbox.
        </p>
        <SubmitButton pendingLabel="Sending">{reply ? "Send reply" : "Send email"}</SubmitButton>
      </div>

      <input type="hidden" name="mailbox" value={mailbox} />
      <input type="hidden" name="style" value={style} />
      <input type="hidden" name="body_html" value={body} />
      {threadId ? <input type="hidden" name="thread_id" value={threadId} /> : null}
    </form>
  );
}
