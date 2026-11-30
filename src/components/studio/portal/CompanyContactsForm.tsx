"use client";

import { useActionState } from "react";
import { ContactMethodsCard, PeopleCard } from "@/components/studio/ClientContactFields";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert } from "@/components/studio/ui";
import { updateCompanyContacts } from "@/lib/portal/company-actions";
import type { ClientRecord } from "@/lib/portal/types";

export function CompanyContactsForm({ client }: { client: ClientRecord }) {
  const [state, formAction] = useActionState(updateCompanyContacts, null);
  return (
    <form action={formAction} className="space-y-6">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <PeopleCard
        client={client}
        description="Who the studio works with. The first person is your primary contact."
      />
      <ContactMethodsCard
        client={client}
        description="Extra emails and phones we can reach. Calendar invites sent to these emails show up under Meetings."
      />
      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving">Save changes</SubmitButton>
      </div>
    </form>
  );
}
