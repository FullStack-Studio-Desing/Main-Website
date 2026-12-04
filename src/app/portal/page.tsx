import type { Metadata } from "next";
import { after } from "next/server";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { PortalOverviewDashboard } from "@/components/studio/portal/PortalOverview";
import { PageIntro } from "@/components/studio/ui";
import { getPortalOverview } from "@/lib/portal/portal-overview";
import { sampleClientProjectActivity } from "@/lib/portal/project-sample";
import { buildAttention, buildFeed } from "@/lib/portal/portal-activity";
import { sampleClientTickets, samplePortal, showPreview } from "@/lib/portal/sample";
import { todayISO } from "@/lib/portal/format";
import { requireClient } from "@/lib/portal/session";
import { listClientProjectInsights, refreshClientInsightsIfStale } from "@/server/insights/sync";

export const metadata: Metadata = {
  title: "Overview · FullStack Studio",
};

export default async function PortalPage() {
  const session = await requireClient();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const home = samplePortal();
      const activity = sampleClientProjectActivity();
      const activityInputs = {
        today: todayISO(),
        invoices: home.invoices,
        payments: home.payments,
        reports: home.reports,
        tickets: sampleClientTickets(),
        updates: activity.updates,
        contracts: [],
        blockedTasks: [],
      };
      const previewOverview = {
        client: home.client,
        amountDue: home.invoices
          .filter((i) => i.status === "sent")
          .reduce((s, i) => s + i.amount, 0),
        unpaidCount: home.invoices.filter((i) => i.status === "sent").length,
        oldestUnpaid: home.invoices.find((i) => i.status === "sent") ?? null,
        activeProjects: home.projects.filter((p) => p.status === "active").length,
        openTasks: activity.projects.reduce((n, p) => n + p.tasks_open, 0),
        openTickets: 1,
        awaitingYou: 1,
        paidThisYear: home.payments.reduce((s, p) => s + p.amount, 0),
        refundedThisYear: 0,
        projectProgress: activity.projects.slice(0, 3),
        recentUpdates: activity.updates.slice(0, 5),
        attention: buildAttention(activityInputs),
        feed: buildFeed(activityInputs),
        tickets: activityInputs.tickets,
      };
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-6">
            <PortalOverviewDashboard overview={previewOverview} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return (
      <PageIntro
        eyebrow="Welcome back"
        title="Not linked yet"
        lede="Ask the studio to attach this login to your company. Then your plan, projects, and payments will show up here."
      />
    );
  }

  const [result, insights] = await Promise.all([
    getPortalOverview(session.profile.client_id),
    listClientProjectInsights(session.profile.client_id).catch(() => []),
  ]);
  // Keeps the numbers current without anyone pressing Sync: stale snapshots refresh after this response.
  const clientId = session.profile.client_id;
  after(() => refreshClientInsightsIfStale(clientId));
  if (!result.ok) return <QueryError reason={result.reason} />;
  if (!result.data) {
    return (
      <PageIntro
        eyebrow="Welcome back"
        title="Not linked yet"
        lede="We could not find a company for this login. Ask the studio to finish the setup."
      />
    );
  }

  return <PortalOverviewDashboard overview={result.data} insights={insights} />;
}