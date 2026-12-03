"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Clock, FolderKanban, ListTodo, PackageCheck } from "lucide-react";
import { formatDate } from "@/lib/portal/format";
import type { ClientProjectActivity, ProjectActivityItem } from "@/lib/portal/project-queries";
import { PillFilter } from "@/components/studio/PillFilter";
import {
  AccentCard,
  EmptyState,
  HeroCard,
  HeroProgress,
  MiniStat,
  ToneBadge,
  heroStatus,
  isOverdue,
  statusLabel,
} from "@/components/studio/ui";
import { Progress } from "@/components/ui/progress";
import { progressClasses, statusTone, type Tone } from "@/components/studio/portal/tones";
import { cn } from "@/lib/utils";

type Filter = "active" | "completed" | "all";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
const isLive = (project: ProjectActivityItem) =>
  project.status === "active" || project.status === "planning" || project.status === "paused";

function percentDone(project: ProjectActivityItem) {
  if (project.tasks_total === 0) return project.status === "completed" ? 100 : 0;
  return Math.round((project.tasks_done / project.tasks_total) * 100);
}

export function PortalProjectsList({ activity }: { activity: ClientProjectActivity }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const visible = useMemo(() => activity.projects.filter((project) => project.status !== "cancelled"), [activity.projects]);
  const live = visible.filter(isLive);
  const delivered = visible.filter((project) => project.status === "completed");
  const [filter, setFilter] = useState<Filter>(live.length ? "active" : "all");
  const rows = visible.filter(
    (project) =>
      filter === "all" || (filter === "active" && isLive(project)) || (filter === "completed" && project.status === "completed"),
  );

  if (activity.projects.length === 0) {
    return (
      <EmptyState
        icon={<FolderKanban />}
        title="No projects yet"
        description="Projects show up here once work is scheduled."
      />
    );
  }

  const openTasks = live.reduce((sum, project) => sum + project.tasks_open, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-4">
        <ProgressHero live={live} deliveredCount={delivered.length} today={today} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
          <MiniStat
            label="Open tasks"
            value={String(openTasks)}
            hint={`across ${plural(live.length, "project")}`}
            icon={<ListTodo />}
            tone="sky"
          />
          <MiniStat
            label="Delivered"
            value={String(delivered.length)}
            hint={delivered.length === 1 ? "project completed" : "projects completed"}
            icon={<PackageCheck />}
            tone="emerald"
          />
        </div>
      </div>

      <div className="space-y-3.5">
        <PillFilter
          options={[
            { value: "active", label: "Active", count: live.length },
            { value: "completed", label: "Completed", count: delivered.length },
            { value: "all", label: "All", count: visible.length },
          ]}
          value={filter}
          onChange={setFilter}
        />
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {filter === "active" ? "Nothing in progress right now." : "No projects match this filter."}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((project) => (
              <ProjectCard key={project.id} project={project} overdue={isOverdue(project, today)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Overall progress across live projects, the most urgent due date, and a jump into that project. */
function ProgressHero({
  live,
  deliveredCount,
  today,
}: {
  live: ProjectActivityItem[];
  deliveredCount: number;
  today: string;
}) {
  const done = live.reduce((sum, project) => sum + project.tasks_done, 0);
  const total = live.reduce((sum, project) => sum + project.tasks_total, 0);
  const percent = live.length === 0 ? 100 : total === 0 ? 0 : Math.round((done / total) * 100);
  const overdue = live.filter((project) => isOverdue(project, today));
  // The project to open first: past due, then the nearest due date, undated ones last.
  const focus = [...live].sort((a, b) => {
    const late = Number(isOverdue(b, today)) - Number(isOverdue(a, today));
    return late || (a.due_on ?? "9999").localeCompare(b.due_on ?? "9999");
  })[0];

  const status =
    live.length === 0
      ? "All delivered"
      : overdue.length
        ? `${plural(overdue.length, "project")} past due`
        : focus?.due_on
          ? `Next due ${formatDate(focus.due_on)}`
          : "On track";
  const caption =
    live.length === 0
      ? `${plural(deliveredCount, "project")} delivered. Nothing in progress right now.`
      : total === 0
        ? `${plural(live.length, "active project")}, tasks coming soon`
        : `${done} of ${total} tasks done across ${plural(live.length, "active project")}`;

  return (
    <HeroCard
      eyebrow="Overall progress"
      status={status}
      statusColor={
        live.length === 0 ? heroStatus.good : overdue.length ? heroStatus.bad : focus?.due_on ? heroStatus.warn : heroStatus.good
      }
      value={`${percent}%`}
      caption={caption}
      action={focus ? { label: `Open ${focus.name}`, href: `/portal/projects/${focus.id}`, icon: <ArrowRight /> } : undefined}
    >
      {live.length > 0 ? <HeroProgress percent={percent} color={overdue.length ? heroStatus.bad : heroStatus.good} /> : null}
    </HeroCard>
  );
}

function ProjectCard({ project, overdue }: { project: ProjectActivityItem; overdue: boolean }) {
  const percent = percentDone(project);
  const tone: Tone = overdue ? "rose" : statusTone[project.status] ?? "slate";
  const bar = progressClasses(percent);
  return (
    <AccentCard tone={tone} href={`/portal/projects/${project.id}`}>
      <div className="flex items-center justify-between gap-3">
        <ToneBadge tone={tone} label={overdue ? "Past due" : statusLabel(project.status)} />
        {project.due_on && project.status !== "completed" ? (
          <span className={cn("flex items-center gap-1.5 text-xs", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
            <Clock className="size-3.5" />
            {formatDate(project.due_on)}
          </span>
        ) : null}
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold leading-tight">{project.name}</h3>
        {project.description ? <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p> : null}
      </div>
      <div className="flex items-center gap-3">
        <Progress
          value={percent}
          aria-label={`${project.name} progress`}
          className={cn("h-2.5", bar.track)}
          indicatorClassName={bar.bar}
        />
        <span className={cn("w-11 shrink-0 text-right text-sm font-semibold tabular-nums", bar.text)}>{percent}%</span>
      </div>
      <p className="text-xs tabular-nums text-muted-foreground">
        {project.tasks_total === 0 ? "No tasks yet" : `${project.tasks_done} of ${project.tasks_total} tasks done · ${plural(project.tasks_open, "open task")}`}
      </p>
    </AccentCard>
  );
}
