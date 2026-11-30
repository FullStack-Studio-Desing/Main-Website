import type { Metadata } from "next";
import { Blocked, PreviewNote } from "@/components/studio/Blocked";
import { TicketForm, type TicketFormDefaults } from "@/components/studio/tickets/TicketForm";
import { BackLink, PageIntro } from "@/components/studio/ui";
import { samplePortal, showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/portal/validators";
import type { TicketCategory } from "@/lib/portal/types";

type Props = {
  searchParams?: Promise<{ project?: string; category?: string; invoice?: string }>;
};

const prefillCategories: TicketCategory[] = ["bug", "change_request", "question", "content_update", "billing", "account"];

/** Prefill from links like /portal/tickets/new?project=<id> or ?invoice=<id>. */
async function readDefaults(
  params: Awaited<NonNullable<Props["searchParams"]>>,
  clientId: string | null,
): Promise<TicketFormDefaults> {
  const defaults: TicketFormDefaults = {};
  if (params.project && isUuid(params.project)) defaults.projectId = params.project;
  const category = prefillCategories.find((value) => value === params.category);
  if (category) defaults.category = category;

  if (clientId && params.invoice && isUuid(params.invoice)) {
    const supabase = await createClient();
    const invoice = await supabase
      .from("invoices")
      .select("number, title, project_id")
      .eq("id", params.invoice)
      .eq("client_id", clientId)
      .maybeSingle();
    if (invoice.data) {
      defaults.category = "billing";
      defaults.title = `Question about invoice ${invoice.data.number}`;
      defaults.description = `Invoice ${invoice.data.number} (${invoice.data.title}):\n\n`;
      if (invoice.data.project_id) defaults.projectId = String(invoice.data.project_id);
    }
  }
  return defaults;
}

export const metadata: Metadata = {
  title: "Open ticket · FullStack Studio",
};

export default async function PortalNewTicketPage({ searchParams }: Props) {
  const session = await requireClient();
  const params = searchParams ? await searchParams : {};

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const { projects } = samplePortal();
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12 space-y-6">
            <BackLink href="/portal/tickets">Back to Support</BackLink>
            <PageIntro title="Open a ticket" lede="Describe what you need. The studio gets an email right away." />
            <TicketForm projects={projects} defaults={await readDefaults(params, null)} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return (
      <PageIntro
        title="Open a ticket"
        lede="This login is not linked to a company yet. Ask the studio to finish the setup."
      />
    );
  }

  const supabase = await createClient();
  const projectsRes = await supabase
    .from("projects")
    .select("*")
    .eq("client_id", session.profile.client_id)
    .order("status", { ascending: true })
    .order("name", { ascending: true });

  const projects = projectsRes.data ?? [];

  return (
    <div className="space-y-6">
      <BackLink href="/portal/tickets">Back to Support</BackLink>
      <PageIntro title="Open a ticket" lede="Describe what you need. The studio gets an email right away." />
      <TicketForm
        projects={projects}
        defaults={await readDefaults(params, session.profile.client_id)}
      />
    </div>
  );
}