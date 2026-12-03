"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import type { ActionState } from "@/lib/portal/types";
import { removeMetaTokenAction, saveMetaTokenAction } from "@/lib/portal/insights-actions";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MetaConnection } from "@/server/insights/meta";

const TITLE = "Meta ads (studio token)";
const DESCRIPTION = "Optional fallback for clients without their own token. Each client's token goes on their Insights tab.";

/** Settings card: paste the studio's Meta token. It is checked with Meta and never shown again. */
export function MetaAdsTokenCard({ state }: { state: MetaConnection }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saveState, saveAction] = useActionState<ActionState, FormData>(saveMetaTokenAction, null);

  if (state.status === "schema") {
    return (
      <SectionCard title={TITLE} description={DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Run <code className="font-mono text-[13px]">supabase/migrations/20261203200000_meta_insights_token.sql</code> in Supabase, then refresh.
        </p>
      </SectionCard>
    );
  }

  const connected = state.status === "connected";
  return (
    <SectionCard
      title={TITLE}
      description={connected ? "Connected. Client ad results sync nightly with the other insights." : DESCRIPTION}
      action={
        connected && state.source === "admin" ? (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await removeMetaTokenAction();
                if (result?.error) toast.error(result.error);
                else toast.success("Meta token removed");
                router.refresh();
              })
            }
          >
            <Trash2 />
            Remove
          </Button>
        ) : undefined
      }
    >
      {connected ? (
        <div className="mb-4 space-y-1 text-sm">
          <p>
            {state.accountName ? (
              <>
                Token for <span className="font-medium">{state.accountName}</span>
              </>
            ) : (
              "Token set in the server env (META_ACCESS_TOKEN)"
            )}{" "}
            <Badge variant="outline" className="ml-1 font-mono">
              ••••{state.last4}
            </Badge>
          </p>
          {state.updatedAt ? (
            <p className="text-xs text-muted-foreground">
              Saved {new Date(state.updatedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
            </p>
          ) : null}
        </div>
      ) : null}
      {state.status === "connected" && state.source === "env" ? null : (
        <form action={saveAction} className="space-y-4">
          {saveState?.error ? <Alert tone="error">{saveState.error}</Alert> : null}
          {saveState?.notice ? <Alert tone="notice">{saveState.notice}</Alert> : null}
          <Field
            label={connected ? "Replace access token" : "Access token"}
            hint="Meta Business Settings → Users → System users → Generate new token, with the ads_read permission and your clients' ad accounts assigned. It is checked with Meta, stored on the server, and never shown again."
          >
            <Input
              name="meta_access_token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="EAAB…"
              required
            />
          </Field>
          <SubmitButton pendingLabel="Checking with Meta">{connected ? "Replace token" : "Save token"}</SubmitButton>
        </form>
      )}
    </SectionCard>
  );
}
