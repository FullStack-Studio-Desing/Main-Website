import "server-only";
import { str } from "@/lib/mobile/admin-http";

/** App JSON → the field names ProjectForm.tsx posts (parseProject reads these). */
export function projectFields(body: Record<string, unknown>, withClient: boolean) {
  return {
    ...(withClient ? { client_id: str(body.clientId) } : {}),
    name: str(body.name),
    status: str(body.status),
    budget: str(body.budget),
    started_on: str(body.startedOn),
    due_on: str(body.dueOn),
    description: str(body.description),
    notes: str(body.notes),
  };
}
