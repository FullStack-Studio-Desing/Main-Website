import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { ClientDetail } from "@/components/studio/ClientDetail";
import { getClientBundle } from "@/lib/portal/queries";
import { listAdminTickets } from "@/lib/portal/ticket-queries";
import { sampleBundle, showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import { listClientProjectInsights } from "@/server/insights/sync";
import { listRecurringInvoices } from "@/server/billing/recurring";
import { listTempPasswords } from "@/server/vault/temp-passwords";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "Client · FullStack Studio",
};

export default async function ClientPage({ params }: Props) {
  const { id } = await params;
  const session = await requireAdmin();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const sample = sampleBundle(id);
      if (!sample) return <Blocked session={session} />;
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <ClientDetail {...sample} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  const [result, ticketsResult, projectInsights, recurring, tempPasswords] = await Promise.all([
    getClientBundle(id),
    listAdminTickets({ clientId: id, limit: 50 }),
    listClientProjectInsights(id).catch(() => []),
    createClient().then((db) => listRecurringInvoices(db, id)).catch(() => null),
    listTempPasswords(id).catch(() => null),
  ]);
  if (!result.ok) return <QueryError reason={result.reason} />;
  if (!result.data) notFound();
  const tickets = ticketsResult.ok ? ticketsResult.data : [];
  const ticketsPending = !ticketsResult.ok && ticketsResult.reason === "schema";
  return (
    <ClientDetail
      {...result.data}
      tickets={tickets}
      ticketsPending={ticketsPending}
      projectInsights={Object.fromEntries(projectInsights.map((item) => [item.project_id, item.data]))}
      recurring={recurring}
      tempPasswords={tempPasswords}
    />
  );
}
