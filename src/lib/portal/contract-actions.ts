"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import {
  contractContentType,
  sanitizeContractFileName,
  validateContractMeta,
  type ContractUploadMeta,
} from "@/lib/portal/contract-limits";
import { requireAdmin } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import { deleteObject, headObject, isR2TicketsConfigured, presignPut } from "@/server/storage/r2";

const MIGRATION_ERROR = "Run the project contracts SQL migration, then try again.";
const LABEL_MAX = 140;

async function adminContext(): Promise<{ userId: string } | { error: string }> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const session = await requireAdmin();
  if (session.kind === "ready") return { userId: session.userId };
  if (session.kind === "schema") return { error: "Run the portal SQL migration, then try again." };
  if (session.kind === "needs-promotion") return { error: "This account is not an admin yet." };
  return { error: "The portal is not ready yet." };
}

function safeDbError(error: { code?: string; message?: string } | null, fallback: string): ActionState {
  if (!error) return { error: fallback };
  console.error(`[contracts] ${fallback}`, error.message ?? "unknown");
  if (isSchemaError(error)) return { error: MIGRATION_ERROR };
  return { error: fallback };
}

function contractsR2Ready() {
  return isR2TicketsConfigured();
}

function revalidateProject(projectId: string, clientId?: string) {
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/admin/projects");
  revalidatePath("/portal");
  revalidatePath(`/portal/projects/${projectId}`);
  if (clientId) revalidatePath(`/admin/clients/${clientId}`);
}

async function resolveProject(
  projectId: string,
): Promise<{ projectId: string; clientId: string } | { error: string }> {
  if (!isUuid(projectId)) return { error: "That project could not be found." };
  const supabase = await createClient();
  const res = await supabase.from("projects").select("id, client_id").eq("id", projectId).maybeSingle();
  if (res.error) {
    const state = safeDbError(res.error, "That project could not be loaded.");
    return { error: state?.error ?? "That project could not be loaded." };
  }
  if (!res.data) return { error: "That project could not be found." };
  return { projectId: String(res.data.id), clientId: String(res.data.client_id) };
}

export async function requestProjectContractUploads(
  projectId: string,
  files: ContractUploadMeta[],
  label?: string | null,
): Promise<ActionState & { uploads?: { id: string; uploadUrl: string }[] }> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };

  const validation = validateContractMeta(files);
  if (validation) return { error: validation };

  const trimmedLabel = label?.trim() || null;
  if (trimmedLabel && trimmedLabel.length > LABEL_MAX) {
    return { error: `Keep the label under ${LABEL_MAX} characters.` };
  }

  if (!contractsR2Ready()) {
    return {
      error:
        "File uploads are not configured yet. Finish the R2 setup in docs/r2-tickets.md, then try again.",
    };
  }
  if (!hasServiceRole()) {
    return { error: "File uploads need SUPABASE_SERVICE_ROLE_KEY on the server." };
  }

  const scope = await resolveProject(projectId);
  if ("error" in scope) return { error: scope.error };

  const db = createAdminClient();
  const uploads: { id: string; uploadUrl: string }[] = [];

  for (const file of files) {
    const safeName = sanitizeContractFileName(file.name);
    const fileId = randomUUID();
    const r2Key = `projects/${scope.clientId}/${scope.projectId}/${fileId}/${safeName}`;
    const contentType = contractContentType(file.type, safeName);

    const row = await db
      .from("project_contracts")
      .insert({
        project_id: scope.projectId,
        client_id: scope.clientId,
        uploaded_by: gate.userId,
        r2_key: r2Key,
        file_name: safeName,
        content_type: contentType,
        size_bytes: file.size,
        label: trimmedLabel,
        visible_to_client: true,
        status: "pending",
      })
      .select("id")
      .single();

    if (row.error || !row.data) {
      const failed = safeDbError(row.error, "Could not start the upload.");
      return { error: failed?.error ?? "Could not start the upload." };
    }

    try {
      const uploadUrl = await presignPut(r2Key, contentType, file.size);
      uploads.push({ id: String(row.data.id), uploadUrl });
    } catch (error) {
      console.error("[contracts] presign failed", error);
      await db.from("project_contracts").delete().eq("id", row.data.id);
      return { error: "Could not sign the upload URL. Check R2 credentials." };
    }
  }

  return { notice: "Upload URLs ready.", uploads };
}

export async function confirmProjectContractUploads(
  contractIds: string[],
): Promise<ActionState & { confirmed?: number }> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };

  if (!contractIds.length) return { error: "No contracts to confirm." };
  if (!contractsR2Ready()) return { error: "File uploads are not configured yet." };
  if (!hasServiceRole()) {
    return { error: "File uploads need SUPABASE_SERVICE_ROLE_KEY on the server." };
  }

  const db = createAdminClient();
  let confirmed = 0;
  let projectId: string | null = null;
  let clientId: string | null = null;

  for (const rawId of contractIds) {
    if (!isUuid(rawId)) continue;
    const row = await db
      .from("project_contracts")
      .select("id, project_id, client_id, r2_key, size_bytes, content_type, status")
      .eq("id", rawId)
      .maybeSingle();
    if (row.error || !row.data || row.data.status !== "pending") continue;

    projectId = String(row.data.project_id);
    clientId = String(row.data.client_id);

    try {
      const head = await headObject(String(row.data.r2_key));
      const remoteSize = head.ContentLength;
      const remoteType = head.ContentType ?? "";
      const expected = Number(row.data.size_bytes);
      if (remoteSize == null || remoteSize !== expected) {
        await deleteObject(String(row.data.r2_key));
        await db.from("project_contracts").update({ status: "rejected" }).eq("id", rawId);
        continue;
      }
      await db
        .from("project_contracts")
        .update({
          status: "ready",
          content_type: remoteType || String(row.data.content_type),
          size_bytes: remoteSize,
        })
        .eq("id", rawId);
      confirmed += 1;
    } catch (error) {
      console.error("[contracts] confirm upload failed", rawId, error);
      await db.from("project_contracts").update({ status: "rejected" }).eq("id", rawId);
    }
  }

  if (projectId) revalidateProject(projectId, clientId ?? undefined);
  return { notice: "Uploads confirmed.", confirmed };
}

export async function deleteProjectContract(contractId: string): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };
  if (!isUuid(contractId)) return { error: "That contract could not be found." };
  if (!hasServiceRole()) {
    return { error: "Deleting contracts needs SUPABASE_SERVICE_ROLE_KEY on the server." };
  }

  const db = createAdminClient();
  const row = await db
    .from("project_contracts")
    .select("id, project_id, client_id, r2_key")
    .eq("id", contractId)
    .maybeSingle();
  if (row.error) return safeDbError(row.error, "That contract could not be loaded.");
  if (!row.data) return { error: "That contract could not be found." };

  if (contractsR2Ready()) {
    try {
      await deleteObject(String(row.data.r2_key));
    } catch (error) {
      console.warn("[contracts] R2 delete failed", contractId, error);
    }
  }

  const deleted = await db.from("project_contracts").delete().eq("id", contractId);
  if (deleted.error) return safeDbError(deleted.error, "Could not delete that contract.");

  revalidateProject(String(row.data.project_id), String(row.data.client_id));
  return { notice: "Contract deleted." };
}

export async function setProjectContractVisibility(
  contractId: string,
  visibleToClient: boolean,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };
  if (!isUuid(contractId)) return { error: "That contract could not be found." };

  const supabase = await createClient();
  const row = await supabase
    .from("project_contracts")
    .update({ visible_to_client: visibleToClient })
    .eq("id", contractId)
    .select("id, project_id, client_id")
    .maybeSingle();
  if (row.error) return safeDbError(row.error, "Could not update visibility.");
  if (!row.data) return { error: "That contract could not be found." };

  revalidateProject(String(row.data.project_id), String(row.data.client_id));
  return { notice: visibleToClient ? "Visible to client." : "Hidden from client." };
}

export async function updateProjectContractLabel(
  contractId: string,
  label: string | null,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };
  if (!isUuid(contractId)) return { error: "That contract could not be found." };

  const trimmed = label?.trim() || null;
  if (trimmed && trimmed.length > LABEL_MAX) {
    return { error: `Keep the label under ${LABEL_MAX} characters.` };
  }

  const supabase = await createClient();
  const row = await supabase
    .from("project_contracts")
    .update({ label: trimmed })
    .eq("id", contractId)
    .select("id, project_id, client_id")
    .maybeSingle();
  if (row.error) return safeDbError(row.error, "Could not update the label.");
  if (!row.data) return { error: "That contract could not be found." };

  revalidateProject(String(row.data.project_id), String(row.data.client_id));
  return { notice: "Label saved." };
}
