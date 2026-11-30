import Link from "next/link";
import { FileText, FolderKanban, LifeBuoy, Wallet } from "lucide-react";
import { formatDate, formatUsd } from "@/lib/portal/format";
import type { PortalOverview } from "@/lib/portal/portal-overview";
import { ActionCenter, ActivityFeed } from "@/components/studio/portal/PortalActivity";
import { Progress } from "@/components/ui/progress";
import { progressClasses } from "@/components/studio/portal/tones";
import { cn } from "@/lib/utils";
import { EmptyState, PageIntro, Section, StatCard, StatusBadge } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function PortalOverviewDashboard({ overview }: { overview: PortalOverview }) {
  const { client } = overview;
  const overdue =
    overview.oldestUnpaid?.due_on &&
    overview.oldestUnpaid.due_on < new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

  return (
    <>
      <PageIntro
        eyebrow="Welcome back"
        title={client.company_name}
        lede={`${client.plan_name} · ${formatUsd(client.monthly_amount)} a month`}
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Amount due"
          tone={overview.amountDue > 0 ? (overdue ? "rose" : "amber") : "emerald"}
          value={formatUsd(overview.amountDue)}
          hint={
            overview.unpaidCount
              ? `${overview.unpaidCount} unpaid${overdue ? " · past due" : ""}`
              : "All caught up"
          }
          icon={<FileText />}
        />
        <StatCard
          label="Active projects"
          tone="sky"
          value={String(overview.activeProjects)}
          hint={overview.openTasks ? `${overview.openTasks} tasks open` : "No open tasks"}
          icon={<FolderKanban />}
        />
        <StatCard
          label="Open tickets"
          tone={overview.awaitingYou ? "amber" : "violet"}
          value={String(overview.openTickets)}
          hint={overview.awaitingYou ? `${overview.awaitingYou} awaiting your reply` : "No action needed"}
          icon={<LifeBuoy />}
        />
        <StatCard
          label="Paid this year"
          tone="emerald"
          value={formatUsd(overview.paidThisYear)}
          hint={overview.refundedThisYear ? `${formatUsd(overview.refundedThisYear)} refunded` : undefined}
          icon={<Wallet />}
        />
      </div>

      <ActionCenter items={overview.attention} />

      {overview.projectProgress.length === 0 &&
      overview.recentUpdates.length === 0 &&
      overview.unpaidCount === 0 &&
      overview.openTickets === 0 &&
      overview.feed.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Your workspace is ready"
            description="Open a support ticket or review your company profile when you need something."
            action={
              <Button asChild variant="outline">
                <Link href="/portal/tickets">Support</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {overview.projectProgress.length ? (
          <Section title="Projects" lede="Latest progress on active work.">
            <div className="grid gap-4 md:grid-cols-3">
              {overview.projectProgress.map((project) => (
                <Card key={project.id}>
                  <CardContent className="space-y-3 p-6">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/portal/projects/${project.id}`} className="font-medium hover:underline">
                        {project.name}
                      </Link>
                      <StatusBadge status={project.status} />
                    </div>
                    <ProjectBar
                      percent={
                        project.tasks_total === 0
                          ? project.status === "completed"
                            ? 100
                            : 0
                          : Math.round((project.tasks_done / project.tasks_total) * 100)
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      {project.tasks_done} of {project.tasks_total} tasks done
                      {project.due_on ? ` · Due ${formatDate(project.due_on)}` : ""}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Button asChild variant="link" className="mt-3 h-auto px-0">
              <Link href="/portal/projects">View all projects</Link>
            </Button>
          </Section>
          ) : null}

          <div className="mt-10">
            <ActivityFeed items={overview.feed} />
          </div>
        </>
      )}
    </>
  );
}
function ProjectBar({ percent }: { percent: number }) {
  const tone = progressClasses(percent);
  return (
    <div className="flex items-center gap-3">
      <Progress
        value={percent}
        className={cn("h-2.5", tone.track)}
        indicatorClassName={tone.bar}
        aria-label={`${percent}% done`}
      />
      <span className={cn("w-10 shrink-0 text-right text-sm font-semibold tabular-nums", tone.text)}>
        {percent}%
      </span>
    </div>
  );
}
