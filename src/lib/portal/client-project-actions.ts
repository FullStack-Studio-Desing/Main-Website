"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import { requireClient } from "@/lib/portal/session";
import { ticketRateLimit } from "@/lib/portal/ticket-rate-limit";
import type { ActionState, UpdateFeedbackKind } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import { notifyStudioProjectActivity } from "@/server/billing/ticket-mail";

const PHASE2_ERROR = "This feature is not switched on yet. The studio has been told.";
const FEEDBACK_MAX = 4000;
const feedbackKinds: UpdateFeedbackKind[] = ["approved", "changes_requested", "comment"];

async function clientGate(): Promise<
  { userId: string; clientId: string; name: string } | { error: string }
> {
  const session = await requireClient();
  if (session.kind !== "ready" || !session.profile.client_id) {
    return { error: "This login is not linked to a company yet." };
  }
  return {
    userId: session.userId,
    clientId: session.profile.client_id,
    name: session.profile.full_name?.trim() || session.email,
  };
}

function dbError(error: { code?: string; message?: string }, fallback: string): ActionState {
  console.error("[portal] client project action", error.code, error.message);
  if (isSchemaError(error) || error.code === "42703") return { error: PHASE2_ERROR };
  if (error.code === "23505") return { error: "You already did that." };
  if (error.code === "42501") return { error: "That is not available for your account." };
  return { error: fallback };
}

function revalidateProject(projectId: string, clientId: string) {
  revalidatePath(`/portal/projects/${projectId}`);
  revalidatePath("/portal/documents");
  revalidatePath("/portal");
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/admin/clients/${clientId}`);
}

/**
 * Accept a contract the studio marked "requires acceptance". Records the typed
 * name, time, IP, and browser. RLS checks the file is this client's, visible,
 * ready, and actually requires acceptance.
 */
export async function acceptContract(contractId: string, fullName: string): Promise<ActionState> {
  const gate = await clientGate();
  if ("error" in gate) return gate;
  if (!isUuid(contractId)) return { error: "That document could not be found." };

  const name = fullName.replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 120) return { error: "Type your full name to accept." };

  const supabase = await createClient();
  const contract = await supabase
    .from("project_contracts")
    .select("id, project_id, client_id, file_name, label")
    .eq("id", contractId)
    .eq("client_id", gate.clientId)
    .maybeSingle();
  if (contract.error) return dbError(contract.error, "That document could not be loaded.");
  if (!contract.data) return { error: "That document could not be found." };

  const head = await headers();
  const ip = (head.get("x-forwarded-for") ?? head.get("x-real-ip") ?? "").split(",")[0].trim();
  const inserted = await supabase.from("contract_acceptances").insert({
    contract_id: contractId,
    client_id: gate.clientId,
    accepted_by: gate.userId,
    full_name: name,
    ip: ip.slice(0, 64) || null,
    user_agent: (head.get("user-agent") ?? "").slice(0, 400) || null,
  });
  if (inserted.error) return dbError(inserted.error, "Your acceptance could not be saved.");

  const projectId = String(contract.data.project_id);
  const title = String(contract.data.label || contract.data.file_name);
  after(() =>
    notifyStudioProjectActivity({
      clientId: gate.clientId,
      projectId,
      cooldownKey: `accept:${contractId}:${gate.userId}`,
      summary: `accepted “${title}”`,
      body: `Accepted by ${name}.`,
      tab: "contracts",
    }),
  );

  revalidateProject(projectId, gate.clientId);
  return { notice: "Accepted. The studio has a record of it." };
}

/** Approve a delivery, request changes, or comment on a project update. */
export async function submitUpdateFeedback(
  updateId: string,
  kind: string,
  body: string,
): Promise<ActionState> {
  const gate = await clientGate();
  if ("error" in gate) return gate;
  if (!isUuid(updateId)) return { error: "That update could not be found." };
  const feedbackKind = feedbackKinds.find((value) => value === kind);
  if (!feedbackKind) return { error: "Choose approve, request changes, or comment." };

  const text = body.trim();
  if (text.length > FEEDBACK_MAX) return { error: `Keep it under ${FEEDBACK_MAX} characters.` };
  if (feedbackKind !== "approved" && text.length < 2) {
    return { error: "Add a short note so the studio knows what to change." };
  }
  if (!ticketRateLimit(`feedback:${gate.userId}`, 40, 60 * 60 * 1000)) {
    return { error: "Too much feedback in a short time. Try again in a little while." };
  }

  const supabase = await createClient();
  const update = await supabase
    .from("project_updates")
    .select("id, project_id, client_id, visible_to_client")
    .eq("id", updateId)
    .eq("client_id", gate.clientId)
    .eq("visible_to_client", true)
    .maybeSingle();
  if (update.error) return dbError(update.error, "That update could not be loaded.");
  if (!update.data) return { error: "That update could not be found." };

  const projectId = String(update.data.project_id);
  const inserted = await supabase.from("project_update_feedback").insert({
    update_id: updateId,
    project_id: projectId,
    client_id: gate.clientId,
    author_id: gate.userId,
    author_name: gate.name.slice(0, 120),
    kind: feedbackKind,
    body: text || null,
  });
  if (inserted.error) return dbError(inserted.error, "Your feedback could not be saved.");

  const summary =
    feedbackKind === "approved"
      ? "approved a delivery"
      : feedbackKind === "changes_requested"
        ? "requested changes"
        : "commented on an update";
  after(() =>
    notifyStudioProjectActivity({
      clientId: gate.clientId,
      projectId,
      cooldownKey: `feedback:${updateId}:${feedbackKind}`,
      summary,
      body: text || null,
      tab: "updates",
    }),
  );

  revalidateProject(projectId, gate.clientId);
  return {
    notice:
      feedbackKind === "approved"
        ? "Approved. Thanks!"
        : feedbackKind === "changes_requested"
          ? "Change request sent to the studio."
          : "Comment sent.",
  };
}
