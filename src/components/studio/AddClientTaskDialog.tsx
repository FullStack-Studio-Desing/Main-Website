"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ListPlus } from "lucide-react";
import { createClientTask } from "@/lib/portal/project-actions";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field } from "@/components/studio/ui";
import { BAND, INK } from "@/components/studio/home";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

export type TaskClientOption = { id: string; name: string };
export type TaskProjectOption = { id: string; name: string; client_id: string };

const GENERAL = "general";
const LAST_CLIENT_KEY = "fssd:last-task-client";

/** Dashboard "Add task": pick a client, one of its open projects (or General tasks), and the task. */
export function AddClientTaskDialog({
  clients,
  projects,
}: {
  clients: TaskClientOption[];
  projects: TaskProjectOption[];
}) {
  const [open, setOpen] = useState(false);
  // Remount the form after each save so it starts clean.
  const [formKey, setFormKey] = useState(0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-opacity hover:opacity-85"
          style={{ backgroundColor: INK, color: BAND }}
        >
          <ListPlus className="size-[15px]" />
          Add task
        </button>
      </DialogTrigger>
      <DialogContent className="studio-app max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a task</DialogTitle>
          <DialogDescription>
            Lands on the client&apos;s project task list, and the client sees it in their portal.
          </DialogDescription>
        </DialogHeader>
        {clients.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add a client first, then you can give them tasks.</p>
        ) : (
          <TaskForm
            key={formKey}
            clients={clients}
            projects={projects}
            onSaved={() => {
              setOpen(false);
              setFormKey((key) => key + 1);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TaskForm({
  clients,
  projects,
  onSaved,
}: {
  clients: TaskClientOption[];
  projects: TaskProjectOption[];
  onSaved: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(createClientTask, null);
  const [clientId, setClientId] = useState(clients[0].id);
  const clientProjects = projects.filter((project) => project.client_id === clientId);
  const hasGeneral = clientProjects.some((project) => project.name === "General tasks");
  const [projectId, setProjectId] = useState(clientProjects[0]?.id ?? GENERAL);

  // Start on the client used last time.
  useEffect(() => {
    try {
      const last = window.localStorage.getItem(LAST_CLIENT_KEY);
      if (last && clients.some((client) => client.id === last)) pickClient(last);
    } catch {
      // Storage blocked; keep the first client.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!state?.notice) return;
    const href = state.projectId ? `/admin/projects/${state.projectId}` : null;
    toast.success(state.notice, href ? { action: { label: "Open project", onClick: () => router.push(href) } } : undefined);
    try {
      window.localStorage.setItem(LAST_CLIENT_KEY, clientId);
    } catch {
      // Not important.
    }
    router.refresh();
    onSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function pickClient(id: string) {
    setClientId(id);
    setProjectId(projects.find((project) => project.client_id === id)?.id ?? GENERAL);
  }

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      {state?.error ? (
        <div className="sm:col-span-2">
          <Alert tone="error">{state.error}</Alert>
        </div>
      ) : null}

      <Field label="Client">
        <NativeSelect name="client_id" value={clientId} onChange={(event) => pickClient(event.target.value)}>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Project">
        <NativeSelect name="project_id" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          {clientProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
          {hasGeneral ? null : <option value={GENERAL}>General tasks (new)</option>}
        </NativeSelect>
      </Field>
      {projectId === GENERAL ? (
        <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">
          Creates a &ldquo;General tasks&rdquo; project for this client the first time.
        </p>
      ) : null}

      <Field label="Task" className="sm:col-span-2">
        <Input name="title" required maxLength={200} placeholder="e.g. Update the homepage hero copy" autoFocus />
      </Field>
      <Field label="Details" className="sm:col-span-2">
        <Textarea name="details" rows={3} maxLength={4000} placeholder="Optional notes for the team and the client" />
      </Field>

      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <Field label="Status">
          <NativeSelect name="status" defaultValue="todo">
            <option value="todo">To do</option>
            <option value="in_progress">Working</option>
            <option value="blocked">Blocked</option>
            <option value="done">Done</option>
          </NativeSelect>
        </Field>
        <Field label="Priority">
          <NativeSelect name="priority" defaultValue="normal">
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </NativeSelect>
        </Field>
        <Field label="Due">
          <Input name="due_on" type="date" />
        </Field>
      </div>

      <div className="flex justify-end sm:col-span-2">
        <SubmitButton pendingLabel="Adding" className="rounded-full px-5">
          Add task
        </SubmitButton>
      </div>
    </form>
  );
}
