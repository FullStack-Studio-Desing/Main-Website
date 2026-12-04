"use client";

import { useActionState, useState } from "react";
import { Repeat } from "lucide-react";
import type { ActionState, PaymentMethodRecord } from "@/lib/portal/types";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field } from "@/components/studio/ui";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { todayISO } from "@/lib/portal/format";
import { WEEKDAYS, describeRule, nextOccurrence, type RecurringRule } from "@/lib/portal/recurrence";

const ordinal = (day: number) =>
  `${day}${day % 100 >= 11 && day % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][day % 10] ?? "th"}`;
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

export function InvoiceForm({
  action,
  clients,
  paymentMethods = [],
  defaultAmount,
  defaultTitle,
  projects,
  defaultProjectId,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  clients?: { id: string; company_name: string }[];
  paymentMethods?: PaymentMethodRecord[];
  defaultAmount?: number;
  defaultTitle?: string;
  /** Optional project link. With `clients`, the list follows the chosen client. */
  projects?: { id: string; name: string; client_id: string }[];
  defaultProjectId?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const [clientId, setClientId] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState<"monthly" | "weekly">("monthly");
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [start, setStart] = useState<"now" | "next">("now");
  const rule: RecurringRule = {
    frequency,
    day_of_month: frequency === "monthly" ? dayOfMonth : null,
    day_of_week: frequency === "weekly" ? dayOfWeek : null,
  };
  const today = todayISO();
  const firstScheduled = nextOccurrence(rule, today, true);
  const afterNow = nextOccurrence(rule, today, false);
  const projectChoices = projects
    ? clients
      ? projects.filter((project) => project.client_id === clientId)
      : projects
    : [];

  return (
    <form action={formAction} className="mt-6 grid gap-5 sm:grid-cols-2">
      {state?.error ? (
        <div className="sm:col-span-2">
          <Alert tone="error">{state.error}</Alert>
        </div>
      ) : null}
      {state?.notice ? (
        <div className="sm:col-span-2">
          <Alert tone="notice">{state.notice}</Alert>
        </div>
      ) : null}

      {clients ? (
        <Field label="Client" className="sm:col-span-2">
          <NativeSelect
            name="client_id"
            required
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
          >
            <option value="" disabled>
              Choose a client
            </option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.company_name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}

      {projects ? (
        <Field
          label="Project"
          className="sm:col-span-2"
          hint={clients && !clientId ? "Choose a client to see its projects." : undefined}
        >
          <NativeSelect
            key={clientId}
            name="project_id"
            defaultValue={defaultProjectId ?? ""}
            disabled={projectChoices.length === 0}
          >
            <option value="">No project</option>
            {projectChoices.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}

      <Field label="Title" className="sm:col-span-2">
        <Input
          name="title"
          required
          maxLength={140}
          defaultValue={defaultTitle ?? "Monthly retainer"}
        />
      </Field>
      <Field label="Amount">
        <Input
          name="amount"
          required
          inputMode="decimal"
          defaultValue={defaultAmount ? String(defaultAmount) : ""}
        />
      </Field>
      <input type="hidden" name="billing_type" value={recurring ? "recurring" : "one_time"} />
      <input type="hidden" name="repeat" value={recurring ? frequency : "none"} />
      {!recurring ? (
        <>
          <Field label="Period label">
            <Input name="period_label" maxLength={80} placeholder="November 2026" />
          </Field>
          <Field label="Due on">
            <Input name="due_on" type="date" />
          </Field>
        </>
      ) : null}

      <div className="rounded-2xl border bg-muted/30 p-4 sm:col-span-2">
        <label className="flex cursor-pointer items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-violet-500/15 text-violet-600 dark:text-violet-400">
            <Repeat className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Make it recurring</span>
            <span className="block text-xs text-muted-foreground">
              {recurring
                ? `${describeRule(rule)} · ${start === "now" ? `first one today, then ${shortDate(afterNow)}` : `first one ${shortDate(firstScheduled)}`}`
                : "Send this invoice automatically every week or month."}
            </span>
          </span>
          <Switch checked={recurring} onCheckedChange={setRecurring} aria-label="Make it recurring" />
        </label>

        {recurring ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="How often">
              <NativeSelect value={frequency} onChange={(event) => setFrequency(event.target.value as "monthly" | "weekly")}>
                <option value="monthly">Every month</option>
                <option value="weekly">Every week</option>
              </NativeSelect>
            </Field>
            {frequency === "monthly" ? (
              <Field label="Day of the month" hint={dayOfMonth >= 29 && dayOfMonth < 31 ? "Shorter months use their last day." : undefined}>
                <NativeSelect name="repeat_day_of_month" value={dayOfMonth} onChange={(event) => setDayOfMonth(Number(event.target.value))}>
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      The {ordinal(day)}
                    </option>
                  ))}
                  <option value={31}>Last day of the month</option>
                </NativeSelect>
              </Field>
            ) : (
              <Field label="Day of the week">
                <NativeSelect name="repeat_day_of_week" value={dayOfWeek} onChange={(event) => setDayOfWeek(Number(event.target.value))}>
                  {WEEKDAYS.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <Field label="Each invoice is due">
              <NativeSelect name="repeat_due_days" defaultValue="0">
                <option value="0">The day it goes out</option>
                <option value="7">7 days later</option>
                <option value="15">15 days later</option>
                <option value="30">30 days later</option>
              </NativeSelect>
            </Field>
            <Field label="First invoice">
              <NativeSelect name="repeat_start" value={start} onChange={(event) => setStart(event.target.value as "now" | "next")}>
                <option value="now">Send one today</option>
                <option value="next">Wait until {shortDate(firstScheduled)}</option>
              </NativeSelect>
            </Field>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Every invoice uses the amount and options below. Stop or pause it anytime from the client&apos;s Billing tab.
            </p>
          </div>
        ) : null}
      </div>

      <Field label="Card on file">
        <NativeSelect name="payment_method_id" defaultValue="">
          <option value="">Default card</option>
          {paymentMethods.map((method) => (
            <option key={method.id} value={method.id}>
              {(method.brand ?? "Card").toUpperCase()} ···· {method.last_four ?? "????"}
              {method.is_default ? " (default)" : ""}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Notes" className="sm:col-span-2">
        <Textarea name="description" rows={3} maxLength={4000} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
        <input type="checkbox" name="charge_now" value="1" className="h-4 w-4 rounded border-input" />
        {recurring ? "Charge the card on file automatically each time" : "Charge the card on file now with Mercado Pago"}
      </label>
      <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
        <input
          type="checkbox"
          name="send_email"
          value="1"
          defaultChecked
          className="h-4 w-4 rounded border-input"
        />
        {recurring ? "Email the client each time" : "Email the client"}
      </label>
      <div className="sm:col-span-2">
        <SubmitButton pendingLabel="Creating…">{recurring ? "Create recurring invoice" : "Create invoice"}</SubmitButton>
      </div>
    </form>
  );
}
