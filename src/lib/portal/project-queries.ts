import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isAuthKeyError, isSchemaError } from "@/lib/portal/errors";
import { asNumber } from "@/lib/portal/format";
import { getProject, type QueryResult } from "@/lib/portal/queries";
import type {
  ClientRecord,
  InvoiceBillingType,
  InvoiceRecord,
  InvoiceStatus,
  PaymentRecord,
  PaymentStatus,
  ProjectContractRecord,
  ProjectContractStatus,
  ProjectRecord,
  ProjectStatus,
  ProjectTaskRecord,
  ProjectUpdateKind,
  ProjectUpdateRecord,
  TaskPriority,
  TaskStatus,
  UpdateFeedbackKind,
  UpdateFeedbackRecord,
  ContractAcceptance,
} from "@/lib/portal/types";

export type ProjectWorkspace = {
  project: ProjectRecord;
  client: ClientRecord;
  tasks: ProjectTaskRecord[];
  updates: ProjectUpdateRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  contracts: ProjectContractRecord[];
  /** Client feedback on updates. Empty until the phase 2 migration runs. */
  feedback: UpdateFeedbackRecord[];
  /** False until the phase 2 migration (uploads, acceptance, feedback) is applied. */
  phase2Ready: boolean;
  // False until the project tasks migration has been applied.
  tasksReady: boolean;
  // False until the project contracts migration has been applied.
  contractsReady: boolean;
};

export type ProjectActivityItem = ProjectRecord & {
  tasks_total: number;
  tasks_done: number;
  tasks_open: number;
};

export type ClientProjectActivity = {
  projects: ProjectActivityItem[];
  updates: (ProjectUpdateRecord & { project_name: string })[];
};

type TaskRow = {
  id: string;
  project_id: string;
  client_id: string;
  title: string;
  details: string | null;
  status: string;
  priority: string;
  due_on: string | null;
  completed_at: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

type UpdateRow = {
  id: string;
  project_id: string;
  client_id: string;
  kind: string;
  body: string;
  visible_to_client: boolean;
  created_at: string;
  updated_at: string;
};

type InvoiceRow = Omit<InvoiceRecord, "amount" | "billing_type" | "status"> & {
  amount: number | string;
  billing_type: string;
  status: string;
};

type PaymentRow = Omit<PaymentRecord, "amount" | "status"> & {
  amount: number | string;
  status: string;
};

type ProjectRow = Omit<ProjectRecord, "budget" | "status"> & {
  budget: number | string | null;
  status: string;
};

type ContractRow = {
  id: string;
  project_id: string;
  client_id: string;
  uploaded_by: string | null;
  file_name: string;
  content_type: string;
  size_bytes: number | string;
  label: string | null;
  visible_to_client: boolean;
  status: string;
  created_at: string;
  uploaded_by_role?: string | null;
  requires_acceptance?: boolean | null;
};

function contractUrl(id: string) {
  return `/api/projects/contracts/${id}`;
}

function failed(error: { code?: string; message?: string }): QueryResult<never> {
  console.error("[portal]", error.code ?? "", error.message ?? "query failed");
  if (isSchemaError(error)) return { ok: false, reason: "schema" };
  if (isAuthKeyError(error)) return { ok: false, reason: "auth" };
  return { ok: false, reason: "error" };
}

// Missing tables or columns (migration not applied yet) count as "no rows".
function missing(error: { code?: string; message?: string } | null) {
  return Boolean(error && (isSchemaError(error) || error.code === "42703"));
}

function mapTask(row: TaskRow): ProjectTaskRecord {
  return {
    id: row.id,
    project_id: row.project_id,
    client_id: row.client_id,
    title: row.title,
    details: row.details,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    due_on: row.due_on,
    completed_at: row.completed_at,
    sort_order: row.sort_order ?? 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapUpdate(row: UpdateRow): ProjectUpdateRecord {
  return {
    id: row.id,
    project_id: row.project_id,
    client_id: row.client_id,
    kind: row.kind as ProjectUpdateKind,
    body: row.body,
    visible_to_client: Boolean(row.visible_to_client),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapInvoice(row: InvoiceRow): InvoiceRecord {
  return {
    ...row,
    amount: asNumber(row.amount),
    billing_type: row.billing_type as InvoiceBillingType,
    status: row.status as InvoiceStatus,
    project_id: row.project_id ?? null,
  };
}

function mapPayment(row: PaymentRow): PaymentRecord {
  return {
    ...row,
    amount: asNumber(row.amount),
    status: row.status as PaymentStatus,
    invoice_id: row.invoice_id ?? null,
    project_id: row.project_id ?? null,
    mp_order_id: row.mp_order_id ?? null,
  };
}

function mapProject(row: ProjectRow): ProjectRecord {
  return {
    ...row,
    status: row.status as ProjectStatus,
    budget: row.budget === null || row.budget === undefined ? null : asNumber(row.budget),
  };
}

function mapContract(
  row: ContractRow,
  acceptances: ContractAcceptance[] = [],
): ProjectContractRecord {
  return {
    id: row.id,
    project_id: row.project_id,
    client_id: row.client_id,
    uploaded_by: row.uploaded_by,
    file_name: row.file_name,
    content_type: row.content_type,
    size_bytes: asNumber(row.size_bytes),
    label: row.label,
    visible_to_client: Boolean(row.visible_to_client),
    status: row.status as ProjectContractStatus,
    created_at: row.created_at,
    download_url: contractUrl(row.id),
    uploaded_by_role: row.uploaded_by_role === "client" ? "client" : "admin",
    requires_acceptance: Boolean(row.requires_acceptance),
    acceptances: acceptances.filter((item) => item.contract_id === row.id),
  };
}

const priorityRank: Record<TaskPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

// Open tasks first (by due date, then priority), finished tasks last.
export function sortTasks(tasks: ProjectTaskRecord[]) {
  return [...tasks].sort((a, b) => {
    const aDone = a.status === "done" ? 1 : 0;
    const bDone = b.status === "done" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    if (aDone) return (b.completed_at ?? "").localeCompare(a.completed_at ?? "");
    const aDue = a.due_on ?? "9999-12-31";
    const bDue = b.due_on ?? "9999-12-31";
    return (
      aDue.localeCompare(bDue) ||
      priorityRank[a.priority] - priorityRank[b.priority] ||
      a.sort_order - b.sort_order ||
      a.created_at.localeCompare(b.created_at)
    );
  });
}

export async function getProjectWorkspace(
  projectId: string,
): Promise<QueryResult<ProjectWorkspace | null>> {
  const base = await getProject(projectId);
  if (!base.ok) return base;
  if (!base.data) return { ok: true, data: null };

  const supabase = await createClient();
  const [tasksRes, updatesRes, invoicesRes, paymentsRes, contractsRes] = await Promise.all([
    supabase
      .from("project_tasks")
      .select("*")
      .eq("project_id", projectId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("project_updates")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("payments")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    // "*" picks up phase 2 columns when present; mapContract never exposes r2_key.
    supabase
      .from("project_contracts")
      .select("*")
      .eq("project_id", projectId)
      .eq("status", "ready")
      .order("created_at", { ascending: false }),
  ]);

  if (tasksRes.error && !missing(tasksRes.error)) return failed(tasksRes.error);
  if (updatesRes.error && !missing(updatesRes.error)) return failed(updatesRes.error);
  if (invoicesRes.error && !missing(invoicesRes.error)) return failed(invoicesRes.error);
  if (paymentsRes.error && !missing(paymentsRes.error)) return failed(paymentsRes.error);
  if (contractsRes.error && !missing(contractsRes.error)) return failed(contractsRes.error);

  const contractRows = contractsRes.error ? [] : ((contractsRes.data ?? []) as ContractRow[]);
  const [acceptances, feedbackRes] = await Promise.all([
    loadAcceptances(contractRows.map((row) => row.id)),
    supabase
      .from("project_update_feedback")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
  ]);
  const phase2Ready =
    acceptances.ready && !feedbackRes.error && contractRows.every((row) => "uploaded_by_role" in row);

  return {
    ok: true,
    data: {
      ...base.data,
      tasks: tasksRes.error ? [] : sortTasks(((tasksRes.data ?? []) as TaskRow[]).map(mapTask)),
      updates: updatesRes.error ? [] : ((updatesRes.data ?? []) as UpdateRow[]).map(mapUpdate),
      invoices: invoicesRes.error ? [] : ((invoicesRes.data ?? []) as InvoiceRow[]).map(mapInvoice),
      payments: paymentsRes.error ? [] : ((paymentsRes.data ?? []) as PaymentRow[]).map(mapPayment),
      contracts: contractRows.map((row) => mapContract(row, acceptances.items)),
      feedback: feedbackRes.error ? [] : ((feedbackRes.data ?? []) as FeedbackRow[]).map(mapFeedback),
      phase2Ready: contractRows.length ? phase2Ready : acceptances.ready && !feedbackRes.error,
      tasksReady: !tasksRes.error && !updatesRes.error,
      contractsReady: !contractsRes.error,
    },
  };
}

// Portal view: RLS limits rows to the signed-in client's own projects and to
// updates marked visible_to_client. The explicit filters keep admin previews honest.
export async function getClientProjectActivity(
  clientId: string,
): Promise<QueryResult<ClientProjectActivity>> {
  const supabase = await createClient();
  const [projectsRes, tasksRes, updatesRes] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    supabase.from("project_tasks").select("project_id, status").eq("client_id", clientId),
    supabase
      .from("project_updates")
      .select("*")
      .eq("client_id", clientId)
      .eq("visible_to_client", true)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (projectsRes.error) {
    if (missing(projectsRes.error)) return { ok: true, data: { projects: [], updates: [] } };
    return failed(projectsRes.error);
  }
  if (tasksRes.error && !missing(tasksRes.error)) return failed(tasksRes.error);
  if (updatesRes.error && !missing(updatesRes.error)) return failed(updatesRes.error);

  const counts = new Map<string, { total: number; done: number }>();
  if (!tasksRes.error) {
    for (const row of (tasksRes.data ?? []) as { project_id: string; status: string }[]) {
      const entry = counts.get(row.project_id) ?? { total: 0, done: 0 };
      entry.total += 1;
      if (row.status === "done") entry.done += 1;
      counts.set(row.project_id, entry);
    }
  }

  const projects = ((projectsRes.data ?? []) as ProjectRow[]).map((row) => {
    const project = mapProject(row);
    const entry = counts.get(project.id) ?? { total: 0, done: 0 };
    return {
      ...project,
      tasks_total: entry.total,
      tasks_done: entry.done,
      tasks_open: entry.total - entry.done,
    };
  });

  const names = new Map(projects.map((project) => [project.id, project.name]));
  const updates = updatesRes.error
    ? []
    : ((updatesRes.data ?? []) as UpdateRow[])
        .map(mapUpdate)
        .filter((update) => names.has(update.project_id))
        .map((update) => ({ ...update, project_name: names.get(update.project_id) ?? "" }));

  return { ok: true, data: { projects, updates } };
}

export type ClientContract = ProjectContractRecord & { project_name: string };

/** Every contract the studio has shared with this client, newest first. */
export async function listClientContracts(
  clientId: string,
): Promise<QueryResult<ClientContract[]>> {
  const supabase = await createClient();
  const [contractsRes, projectsRes] = await Promise.all([
    supabase
      .from("project_contracts")
      .select("*")
      .eq("client_id", clientId)
      .eq("visible_to_client", true)
      .eq("status", "ready")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("projects").select("id, name").eq("client_id", clientId),
  ]);
  if (contractsRes.error) {
    if (missing(contractsRes.error)) return { ok: true, data: [] };
    return failed(contractsRes.error);
  }
  const names = new Map(
    ((projectsRes.data ?? []) as { id: string; name: string }[]).map((row) => [row.id, row.name]),
  );
  const rows = (contractsRes.data ?? []) as ContractRow[];
  const acceptances = await loadAcceptances(rows.map((row) => row.id));
  return {
    ok: true,
    data: rows.map((row) => ({
      ...mapContract(row, acceptances.items),
      project_name: names.get(row.project_id) ?? "Project",
    })),
  };
}

export type ClientBlockedTask = Pick<ProjectTaskRecord, "id" | "project_id" | "title" | "updated_at"> & {
  project_name: string;
};

/** Blocked tasks on this client's open projects. */
export async function listClientBlockedTasks(
  clientId: string,
): Promise<QueryResult<ClientBlockedTask[]>> {
  const supabase = await createClient();
  const [tasksRes, projectsRes] = await Promise.all([
    supabase
      .from("project_tasks")
      .select("id, project_id, title, updated_at")
      .eq("client_id", clientId)
      .eq("status", "blocked")
      .order("updated_at", { ascending: false })
      .limit(10),
    supabase
      .from("projects")
      .select("id, name")
      .eq("client_id", clientId)
      .in("status", ["planning", "active", "paused"]),
  ]);
  if (tasksRes.error) {
    if (missing(tasksRes.error)) return { ok: true, data: [] };
    return failed(tasksRes.error);
  }
  const names = new Map(
    ((projectsRes.data ?? []) as { id: string; name: string }[]).map((row) => [row.id, row.name]),
  );
  return {
    ok: true,
    data: ((tasksRes.data ?? []) as { id: string; project_id: string; title: string; updated_at: string }[])
      .filter((row) => names.has(row.project_id))
      .map((row) => ({ ...row, project_name: names.get(row.project_id) ?? "" })),
  };
}

type FeedbackRow = {
  id: string;
  update_id: string;
  project_id: string;
  client_id: string;
  author_id: string | null;
  author_name: string | null;
  kind: string;
  body: string | null;
  created_at: string;
};

function mapFeedback(row: FeedbackRow): UpdateFeedbackRecord {
  return {
    id: row.id,
    update_id: row.update_id,
    project_id: row.project_id,
    client_id: row.client_id,
    author_id: row.author_id,
    author_name: row.author_name,
    kind: row.kind as UpdateFeedbackKind,
    body: row.body,
    created_at: row.created_at,
  };
}

/** Acceptances for these contracts. `ready` is false until the phase 2 migration runs. */
async function loadAcceptances(
  contractIds: string[],
): Promise<{ ready: boolean; items: ContractAcceptance[] }> {
  const supabase = await createClient();
  const res = await supabase
    .from("contract_acceptances")
    .select("id, contract_id, full_name, accepted_by, accepted_at")
    .in("contract_id", contractIds.length ? contractIds : ["00000000-0000-0000-0000-000000000000"])
    .order("accepted_at", { ascending: true });
  if (res.error) {
    if (!missing(res.error)) console.error("[portal] contract acceptances", res.error.message);
    return { ready: false, items: [] };
  }
  return { ready: true, items: (res.data ?? []) as ContractAcceptance[] };
}
