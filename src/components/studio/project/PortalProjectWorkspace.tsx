"use client";

import Link from "next/link";
import { CalendarDays, CircleDollarSign, Flag, LifeBuoy } from "lucide-react";
import { formatDate, formatUsd } from "@/lib/portal/format";
import type { ProjectWorkspace } from "@/lib/portal/project-queries";
import type { ProjectTaskRecord, TicketListItem } from "@/lib/portal/types";
import { HashTabs } from "@/components/studio/HashTabs";
import { BillingPanel, billingTotals } from "@/components/studio/project/BillingPanel";
import { ContractsPanel } from "@/components/studio/project/ContractsPanel";
import { ClientUpdateFeedback } from "@/components/studio/project/UpdateFeedback";
import { taskBadge } from "@/components/studio/portal/tones";
import { ProjectProgress } from "@/components/studio/project/ProjectProgress";
import {
  isOverdue as isTaskOverdue,
  priorityLabel,
  priorityVariant,
  taskProgress,
  taskStatusLabel,
} from "@/components/studio/project/labels";
import { UpdateTimeline, UpdateTimelineItem } from "@/components/studio/project/UpdateTimeline";
import { EmptyState, SectionCard, StatCard, StatusBadge } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export function PortalProjectWorkspace({
  workspace,
  tickets = [],
}: {
  workspace: ProjectWorkspace;
  tickets?: TicketListItem[];
}) {
  const {
    project,
    tasks,
    updates,
    invoices,
    payments,
    contracts,
    feedback,
    phase2Ready,
    tasksReady,
    contractsReady,
  } = workspace;
  const clientUpdates = updates.filter((update) => update.visible_to_client);
  const clientContracts = contracts.filter((contract) => contract.visible_to_client);
  const progress = taskProgress(tasks);
  const totals = billingTotals(project, invoices, payments);
  const openTasks = tasks.filter((task) => task.status !== "done");
  const doneTasks = tasks.filter((task) => task.status === "done");
  const ticketByTask = new Map(
    tickets.filter((ticket) => ticket.task_id).map((ticket) => [ticket.task_id!, ticket.number]),
  );
  const openTickets = tickets.filter(
    (ticket) => ticket.status !== "resolved" && ticket.status !== "closed",
  );
  const newTicketHref = `/portal/tickets/new?project=${project.id}`;

  const tabs = [
    { value: "overview", label: "Overview" },
    { value: "tasks", label: "Tasks", count: progress.open || undefined },
    { value: "updates", label: "Updates", count: clientUpdates.length || undefined },
    {
      value: "contracts",
      label: "Contracts",
      count: contractsReady ? clientContracts.length || undefined : undefined,
    },
    { value: "billing", label: "Billing" },
    { value: "support", label: "Support", count: openTickets.length || undefined },
  ];

  return (
    <HashTabs tabs={tabs} defaultValue="overview">
      <TabsContent value="overview" className="mt-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Status"
            tone="violet"
            icon={<Flag />}
            value={<StatusBadge status={project.status} className="text-sm" />}
            hint={project.started_on ? `Started ${formatDate(project.started_on)}` : "No start date"}
          />
          <StatCard
            label="Due"
            tone={progress.overdue > 0 ? "rose" : "amber"}
            icon={<CalendarDays />}
            value={project.due_on ? formatDate(project.due_on) : "Not set"}
            hint={progress.overdue > 0 ? `${progress.overdue} overdue tasks` : "No overdue tasks"}
          />
          <StatCard
            label="Paid"
            tone="emerald"
            icon={<CircleDollarSign />}
            value={formatUsd(totals.paid)}
            hint={
              totals.budget === null
                ? `${formatUsd(totals.invoiced)} invoiced`
                : `of ${formatUsd(totals.budget)} budget`
            }
          />
        </div>

        {tasksReady ? <ProjectProgress tasks={tasks} colorful /> : null}

        {project.description ? (
          <SectionCard title="About this project" description="Scope and goals.">
            <p className="text-sm whitespace-pre-line text-muted-foreground">{project.description}</p>
          </SectionCard>
        ) : null}

        {openTasks.length > 0 ? (
          <SectionCard title="Open tasks" description="What the studio is working on next.">
            <ReadOnlyTaskList tasks={openTasks.slice(0, 5)} ticketByTask={ticketByTask} />
            {openTasks.length > 5 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {openTasks.length - 5} more on the Tasks tab.
              </p>
            ) : null}
          </SectionCard>
        ) : null}
      </TabsContent>

      <TabsContent value="tasks" className="mt-6 space-y-6">
        {tasksReady ? (
          <>
            <SectionCard title="Open" description="In progress, blocked, or not started.">
              {openTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No open tasks.</p>
              ) : (
                <ReadOnlyTaskList tasks={openTasks} ticketByTask={ticketByTask} />
              )}
            </SectionCard>
            <SectionCard title="Done" description="Completed work.">
              {doneTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing marked done yet.</p>
              ) : (
                <ReadOnlyTaskList tasks={doneTasks} ticketByTask={ticketByTask} />
              )}
            </SectionCard>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Tasks are not available yet.</p>
        )}
      </TabsContent>

      <TabsContent value="updates" className="mt-6">
        {clientUpdates.length === 0 ? (
          <EmptyState title="No updates yet" description="The studio will post progress notes here." />
        ) : (
          <UpdateTimeline>
            {clientUpdates.map((update) => (
              <UpdateTimelineItem
                key={update.id}
                update={update}
                footer={
                  <ClientUpdateFeedback
                    update={update}
                    feedback={feedback.filter((item) => item.update_id === update.id)}
                    enabled={phase2Ready}
                  />
                }
              />
            ))}
          </UpdateTimeline>
        )}
      </TabsContent>

      <TabsContent value="contracts" className="mt-6">
        {contractsReady ? (
          <ContractsPanel
            projectId={project.id}
            contracts={clientContracts}
            editable={false}
            clientUploads={phase2Ready}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Contracts are not available yet.</p>
        )}
      </TabsContent>

      <TabsContent value="billing" className="mt-6">
        <BillingPanel project={project} invoices={invoices} payments={payments} />
      </TabsContent>

      <TabsContent value="support" className="mt-6">
        <SectionCard
          title="Project support"
          description="Tickets you have opened about this project."
          action={
            <Button asChild size="sm">
              <Link href={newTicketHref}>
                <LifeBuoy />
                Open ticket
              </Link>
            </Button>
          }
          contentClassName={tickets.length ? "px-0 pb-2" : undefined}
        >
          {tickets.length === 0 ? (
            <EmptyState
              icon={<LifeBuoy />}
              title="No tickets for this project"
              description="Spotted a bug or need a change? Open a ticket and it lands with the team working on this project."
            />
          ) : (
            <ul className="divide-y divide-border">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/portal/tickets/${ticket.number}`}
                    className="flex items-center gap-3 px-6 py-3 transition-colors hover:bg-muted/50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {ticket.title}
                      </span>
                      <span className="block font-mono text-xs text-muted-foreground">
                        {ticket.number} · {formatDate(ticket.last_message_at)}
                      </span>
                    </span>
                    {ticket.unread ? <Badge>New reply</Badge> : null}
                    <StatusBadge status={ticket.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </TabsContent>
    </HashTabs>
  );
}

function ReadOnlyTaskList({
  tasks,
  ticketByTask,
}: {
  tasks: ProjectTaskRecord[];
  ticketByTask: Map<string, string>;
}) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  return (
    <ul className="divide-y divide-border">
      {tasks.map((task) => {
        const overdue = isTaskOverdue(task, today);
        return (
          <li key={task.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{task.title}</p>
              {task.details ? (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{task.details}</p>
              ) : null}
              {ticketByTask.has(task.id) ? (
                <Link
                  href={`/portal/tickets/${ticketByTask.get(task.id)}`}
                  className="mt-1 inline-block font-mono text-xs text-primary hover:underline"
                >
                  From your ticket {ticketByTask.get(task.id)}
                </Link>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <Badge variant={priorityVariant[task.priority]}>{priorityLabel[task.priority]}</Badge>
              <Badge variant="outline" className={taskBadge[task.status]}>{taskStatusLabel[task.status]}</Badge>
              {task.due_on ? (
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    overdue ? "font-medium text-destructive" : "text-muted-foreground"
                  )}
                >
                  Due {formatDate(task.due_on)}
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}