import type { ReactNode } from "react";
import { CalendarDays, CircleDollarSign, Flag, LifeBuoy } from "lucide-react";
import { formatDate, formatUsd } from "@/lib/portal/format";
import type { ProjectWorkspace as Workspace } from "@/lib/portal/project-queries";
import { AdminTicketList } from "@/components/studio/ticket/AdminTicketList";
import { EmptyState, SectionCard, StatCard, StatusBadge } from "@/components/studio/ui";
import type { TicketListItem } from "@/lib/portal/types";
import { BillingPanel, billingTotals } from "@/components/studio/project/BillingPanel";
import { ContractsPanel } from "@/components/studio/project/ContractsPanel";
import { ProjectProgress } from "@/components/studio/project/ProjectProgress";
import { TaskBoard } from "@/components/studio/project/TaskBoard";
import { UpdateTimeline, UpdateTimelineItem } from "@/components/studio/project/UpdateTimeline";
import { UpdatesFeed } from "@/components/studio/project/UpdatesFeed";
import { taskProgress } from "@/components/studio/project/labels";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ProjectWorkspace({
  workspace,
  projectForm,
  tickets = [],
  ticketsPending = false,
  credentials,
}: {
  workspace: Workspace;
  // The edit form is passed in so the page keeps ownership of the bound action.
  projectForm: ReactNode;
  tickets?: TicketListItem[];
  ticketsPending?: boolean;
  /** Saved website logins (admin only), rendered by the page. */
  credentials?: ReactNode;
}) {
  const { project, tasks, updates, invoices, payments, contracts, tasksReady, contractsReady } =
    workspace;
  const progress = taskProgress(tasks);
  const taskIds = new Set(tasks.map((task) => task.id));
  const orphanTickets = tickets.filter((ticket) => !ticket.task_id || !taskIds.has(ticket.task_id));
  const totals = billingTotals(project, invoices, payments);

  return (
    <Tabs defaultValue="overview" className="mt-8">
      <TabsList className="grid h-auto w-full grid-cols-3 gap-1 sm:inline-flex sm:w-auto sm:gap-0">
        <TabsTrigger value="overview" className="px-2 sm:px-3">Overview</TabsTrigger>
        <TabsTrigger value="tasks" className="px-2 sm:px-3">
          Tasks
          {progress.open > 0 ? (
            <span className="ml-1.5 hidden tabular-nums text-muted-foreground sm:inline">
              {progress.open}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="updates" className="px-2 sm:px-3">
          Updates
          {updates.length > 0 ? (
            <span className="ml-1.5 hidden tabular-nums text-muted-foreground sm:inline">
              {updates.length}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="contracts" className="px-2 sm:px-3">
          Contracts
          {contractsReady && contracts.length > 0 ? (
            <span className="ml-1.5 hidden tabular-nums text-muted-foreground sm:inline">
              {contracts.length}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="billing" className="px-2 sm:px-3">Billing</TabsTrigger>
        {credentials ? (
          <TabsTrigger value="logins" className="px-2 sm:px-3">
            Logins
          </TabsTrigger>
        ) : null}
      </TabsList>

      <TabsContent value="overview" className="mt-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Status"
            icon={<Flag />}
            value={<StatusBadge status={project.status} className="text-sm" />}
            hint={project.started_on ? `Started ${formatDate(project.started_on)}` : "No start date"}
          />
          <StatCard
            label="Due"
            icon={<CalendarDays />}
            value={project.due_on ? formatDate(project.due_on) : "Not set"}
            hint={progress.overdue > 0 ? `${progress.overdue} overdue tasks` : "No overdue tasks"}
          />
          <StatCard
            label="Paid"
            icon={<CircleDollarSign />}
            value={formatUsd(totals.paid)}
            hint={
              totals.budget === null
                ? `${formatUsd(totals.invoiced)} invoiced`
                : `of ${formatUsd(totals.budget)} budget`
            }
          />
        </div>

        {tasksReady ? <ProjectProgress tasks={tasks} /> : null}

        {updates.length > 0 ? (
          <SectionCard title="Latest updates" description="The three most recent entries.">
            <UpdateTimeline>
              {updates.slice(0, 3).map((update) => (
                <UpdateTimelineItem key={update.id} update={update} showVisibility />
              ))}
            </UpdateTimeline>
          </SectionCard>
        ) : null}

        <SectionCard
          title="Project details"
          description="Name, status, dates, budget and notes."
          contentClassName="[&>form]:mt-0"
        >
          {projectForm}
        </SectionCard>
      </TabsContent>

      <TabsContent value="tasks" className="mt-6 space-y-8">
        {tasksReady ? (
          <TaskBoard
            projectId={project.id}
            tasks={tasks}
            ticketByTask={Object.fromEntries(
              tickets
                .filter((ticket) => ticket.task_id)
                .map((ticket) => [
                  ticket.task_id!,
                  {
                    number: ticket.number,
                    waiting: ticket.status === "awaiting_studio" || ticket.status === "open",
                  },
                ]),
            )}
          />
        ) : (
          <MigrationNotice />
        )}
        {!ticketsPending && orphanTickets.length > 0 ? (
          <SectionCard
            title="Client tickets without a task"
            description="Usually a task that was deleted. They still need an answer."
          >
            <AdminTicketList tickets={orphanTickets} showClient={false} showProject={false} />
          </SectionCard>
        ) : null}
      </TabsContent>

      <TabsContent value="updates" className="mt-6">
        {tasksReady ? (
          <UpdatesFeed projectId={project.id} updates={updates} feedback={workspace.feedback} />
        ) : (
          <MigrationNotice />
        )}
      </TabsContent>

      <TabsContent value="contracts" className="mt-6">
        {contractsReady ? (
          <ContractsPanel projectId={project.id} contracts={contracts} />
        ) : (
          <MigrationNotice
            subject="Project contracts are not installed yet"
            migration="20261129120000_project_contracts.sql"
          />
        )}
      </TabsContent>

      <TabsContent value="billing" className="mt-6">
        <BillingPanel project={project} invoices={invoices} payments={payments} />
      </TabsContent>

      {credentials ? (
        <TabsContent value="logins" className="mt-6">
          {credentials}
        </TabsContent>
      ) : null}

    </Tabs>
  );
}

function MigrationNotice({
  subject = "Tasks and updates are not installed yet",
  migration = "20261121120000_project_tasks_updates_invoice_links.sql",
}: {
  subject?: string;
  migration?: string;
}) {
  return (
    <Alert>
      <AlertTitle>{subject}</AlertTitle>
      <AlertDescription>
        Run{" "}
        <code className="font-mono text-[13px]">supabase/migrations/{migration}</code> in the
        Supabase SQL editor, then refresh this page.
      </AlertDescription>
    </Alert>
  );
}
