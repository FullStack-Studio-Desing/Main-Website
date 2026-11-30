import type { Metadata } from "next";
import { Blocked, QueryError } from "@/components/studio/Blocked";
import { CompanyContactsForm } from "@/components/studio/portal/CompanyContactsForm";
import { BackLink, PageIntro } from "@/components/studio/ui";
import { getClientBundle } from "@/lib/portal/queries";
import { requireClient } from "@/lib/portal/session";

export const metadata: Metadata = {
  title: "Edit contacts · FullStack Studio",
};

export default async function PortalCompanyEditPage() {
  const session = await requireClient();
  if (session.kind !== "ready") return <Blocked session={session} />;
  if (!session.profile.client_id) {
    return <PageIntro title="Edit contacts" lede="Your login is not linked to a company yet." />;
  }

  const result = await getClientBundle(session.profile.client_id);
  if (!result.ok) return <QueryError reason={result.reason} />;
  if (!result.data) {
    return <PageIntro title="Edit contacts" lede="We could not find your company record." />;
  }

  return (
    <div className="space-y-6">
      <BackLink href="/portal/company">← Company</BackLink>
      <PageIntro
        title="Edit contacts"
        lede="Keep your people and contact details current. Plan, tax ID, and billing email changes go through support."
      />
      <CompanyContactsForm client={result.data.client} />
    </div>
  );
}
