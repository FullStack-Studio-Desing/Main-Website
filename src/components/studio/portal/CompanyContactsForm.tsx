"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { ContactMethodsCard, PeopleCard } from "@/components/studio/ClientContactFields";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { updateCompanyContacts } from "@/lib/portal/company-actions";
import type { ClientRecord } from "@/lib/portal/types";

export function CompanyContactsForm({ client }: { client: ClientRecord }) {
  const [state, formAction] = useActionState(updateCompanyContacts, null);
  return (
    <form action={formAction} className="space-y-6 pb-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <PeopleCard
        client={client}
        description="Who the studio works with. The primary contact gets project updates and is who we call first."
      />
      <ContactMethodsCard
        client={client}
        description="Shared inboxes and office lines. Calendar invites sent to these emails show up under Meetings."
      />

      <div className="flex items-start gap-3 rounded-lg border border-sky-500/30 bg-sky-500/5 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <p>
          Company name, plan, billing email, and tax ID are managed by the studio.{" "}
          <Link href="/portal/tickets/new?category=account" className="font-medium text-foreground underline-offset-4 hover:underline">
            Request a change
          </Link>
          .
        </p>
      </div>

      {/* Stays in reach while scrolling long lists of people. */}
      <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-10 flex items-center justify-between gap-3 rounded-2xl border lg:bottom-4 bg-background/95 p-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <p className="hidden pl-2 text-sm text-muted-foreground sm:block">
          Changes reach the studio as soon as you save.
        </p>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button asChild variant="ghost" className="flex-1 sm:flex-none">
            <Link href="/portal/company">Cancel</Link>
          </Button>
          <SubmitButton pendingLabel="Saving" className="flex-1 sm:flex-none">
            Save changes
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
