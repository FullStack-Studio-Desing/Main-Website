import type { Metadata } from "next";
import { headers } from "next/headers";
import { StudioShell } from "@/components/studio/shell";
import { Toaster } from "@/components/ui/sonner";
import { buildPortalNav, getPortalNavCounts } from "@/lib/portal/portal-nav";
import { samplePortal, showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import { NewTicketFab } from "@/components/studio/portal/NewTicketFab";
import { createClient } from "@/lib/supabase/server";
import type { ProjectRecord } from "@/lib/portal/types";

export const metadata: Metadata = {
  title: "Your plan · FullStack Studio",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireClient();
  const pathname = (await headers()).get("x-pathname") ?? "";

  let counts = { unpaidInvoices: 0, unreadTickets: 0 };
  let projects: Pick<ProjectRecord, "id" | "name" | "status">[] | null = null;
  if (session.kind === "ready" && session.profile.client_id) {
    const clientId = session.profile.client_id;
    const supabase = await createClient();
    const [navCounts, projectsRes] = await Promise.all([
      getPortalNavCounts(clientId),
      supabase.from("projects").select("id, name, status").eq("client_id", clientId).order("created_at", { ascending: false }),
    ]);
    counts = navCounts;
    projects = (projectsRes.data as Pick<ProjectRecord, "id" | "name" | "status">[] | null) ?? [];
  } else if (session.kind === "unconfigured" && showPreview()) {
    const unpaid = samplePortal().invoices.filter(
      (invoice) => invoice.status === "sent" || invoice.status === "failed"
    ).length;
    counts = { unpaidInvoices: unpaid, unreadTickets: 0 };
    projects = samplePortal().projects;
  }

  return (
    <StudioShell
      homeHref="/portal"
      pathname={pathname}
      email={session.kind === "ready" ? session.email : undefined}
      preview={session.kind === "unconfigured"}
      nav={buildPortalNav(counts)}
      wide
    >
      {children}
      {projects ? <NewTicketFab projects={projects} /> : null}
      <Toaster position="top-right" />
    </StudioShell>
  );
}
