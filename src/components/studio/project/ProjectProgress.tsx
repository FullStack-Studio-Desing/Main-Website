import { AlertTriangle, CircleSlash, ListChecks } from "lucide-react";
import type { ProjectTaskRecord } from "@/lib/portal/types";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { taskProgress } from "@/components/studio/project/labels";
import { progressClasses, taskBar } from "@/components/studio/portal/tones";
import type { TaskStatus } from "@/lib/portal/types";
import { cn } from "@/lib/utils";

const segments: { status: TaskStatus; label: string }[] = [
  { status: "done", label: "Done" },
  { status: "in_progress", label: "In progress" },
  { status: "blocked", label: "Blocked" },
  { status: "todo", label: "To do" },
];

function ColorfulProgress({
  tasks,
  stats,
  className,
}: {
  tasks: Pick<ProjectTaskRecord, "status" | "due_on">[];
  stats: ReturnType<typeof taskProgress>;
  className?: string;
}) {
  const tone = progressClasses(stats.percent);
  const counts = segments.map((segment) => ({
    ...segment,
    count: tasks.filter((task) => task.status === segment.status).length,
  }));

  return (
    <Card className={className}>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Progress</p>
            <p className={cn("text-3xl font-semibold tabular-nums tracking-tight", tone.text)}>
              {stats.percent}%
            </p>
          </div>
          <p className="text-sm tabular-nums text-muted-foreground">
            {stats.done} of {stats.total} tasks done
            {stats.overdue ? (
              <span className="ml-2 font-medium text-rose-600 dark:text-rose-400">
                · {stats.overdue} overdue
              </span>
            ) : null}
          </p>
        </div>
        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={`${stats.percent}% of tasks done`}
        >
          {stats.total === 0
            ? null
            : counts.map((segment) =>
                segment.count ? (
                  <div
                    key={segment.status}
                    className={cn("h-full transition-all", taskBar(segment.status))}
                    style={{ width: `${(segment.count / stats.total) * 100}%` }}
                  />
                ) : null,
              )}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {counts.map((segment) => (
            <li key={segment.status} className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span aria-hidden className={cn("size-2.5 rounded-full", taskBar(segment.status))} />
              <span className="tabular-nums font-medium text-foreground">{segment.count}</span>
              {segment.label}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function ProjectProgress({
  tasks,
  className,
  colorful = false,
}: {
  tasks: Pick<ProjectTaskRecord, "status" | "due_on">[];
  className?: string;
  /** Portal: stacked bar by task status with a colored legend. */
  colorful?: boolean;
}) {
  const stats = taskProgress(tasks);
  if (colorful) return <ColorfulProgress tasks={tasks} stats={stats} className={className} />;

  return (
    <Card className={className}>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-muted-foreground">Progress</p>
          <p className="text-sm font-medium tabular-nums text-foreground">
            {stats.done} of {stats.total} done
            <span className="ml-2 text-muted-foreground">{stats.percent}%</span>
          </p>
        </div>
        <Progress value={stats.percent} aria-label="Tasks completed" />
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ListChecks className="size-4" aria-hidden />
            {stats.open} open
          </span>
          <span
            className={
              stats.overdue > 0
                ? "inline-flex items-center gap-1.5 text-destructive"
                : "inline-flex items-center gap-1.5"
            }
          >
            <AlertTriangle className="size-4" aria-hidden />
            {stats.overdue} overdue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CircleSlash className="size-4" aria-hidden />
            {stats.blocked} blocked
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
