import type { NextRequest } from "next/server";
import { adminGate, fail, json, readBody, run, toFormData } from "@/lib/mobile/admin-http";
import { createClient } from "@/lib/supabase/server";
import { createProjectGlobal } from "@/lib/portal/actions";
import { listClientOptions, listProjects } from "@/lib/portal/queries";
import { projectFields } from "./fields";

export const dynamic = "force-dynamic";

type TaskCount = { total: number; done: number };

/** Task totals per project for the list's progress bars. Missing table (migration not run) → none. */
async function taskCounts(): Promise<Map<string, TaskCount>> {
  const counts = new Map<string, TaskCount>();
  const supabase = await createClient();
  const { data, error } = await supabase.from("project_tasks").select("project_id, status");
  if (error) return counts;
  for (const row of (data ?? []) as { project_id: string; status: string }[]) {
    const entry = counts.get(row.project_id) ?? { total: 0, done: 0 };
    entry.total += 1;
    if (row.status === "done") entry.done += 1;
    counts.set(row.project_id, entry);
  }
  return counts;
}

/** GET /api/mobile/admin/projects — the /admin/projects list plus client options for "New project". */
export async function GET() {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const [projectsRes, clientsRes, counts] = await Promise.all([
    listProjects(),
    listClientOptions(),
    taskCounts(),
  ]);
  if (!projectsRes.ok) return fail("Projects could not be loaded.", 500);
  return json({
    projects: projectsRes.data.map((project) => {
      const count = counts.get(project.id) ?? { total: 0, done: 0 };
      return {
        ...project,
        tasks_total: count.total,
        tasks_done: count.done,
        tasks_open: count.total - count.done,
      };
    }),
    clients: clientsRes.ok ? clientsRes.data : [],
  });
}

/** POST /api/mobile/admin/projects — "New project" with a client picker (createProjectGlobal). */
export async function POST(request: NextRequest) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const body = await readBody(request);
  return run(
    () => createProjectGlobal(null, toFormData(projectFields(body, true))),
    "Project added.",
  );
}
