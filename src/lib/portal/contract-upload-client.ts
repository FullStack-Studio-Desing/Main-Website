"use client";

import {
  confirmClientProjectUploads,
  confirmProjectContractUploads,
  requestClientProjectUploads,
  requestProjectContractUploads,
} from "@/lib/portal/contract-actions";
import { contractContentType } from "@/lib/portal/contract-limits";

const PARALLEL = 3;

export type ContractUploadProgress = (index: number, percent: number) => void;

export type ContractUploadResult = { failed: number; error?: string };

function putFile(url: string, file: File, onProgress: (percent: number) => void) {
  return new Promise<boolean>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contractContentType(file.type, file.name));
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
    xhr.onerror = () => resolve(false);
    xhr.onabort = () => resolve(false);
    xhr.send(file);
  });
}

/** Uploads contract files straight to R2, then marks them ready. Never throws. */
export async function uploadProjectContracts(
  projectId: string,
  files: File[],
  onProgress: ContractUploadProgress,
  label?: string | null,
  /** "client" uploads from the portal; scoped to the signed-in client's project. */
  mode: "admin" | "client" = "admin",
): Promise<ContractUploadResult> {
  if (!files.length) return { failed: 0 };
  const request = mode === "client" ? requestClientProjectUploads : requestProjectContractUploads;
  const confirm = mode === "client" ? confirmClientProjectUploads : confirmProjectContractUploads;

  const signed = await request(
    projectId,
    files.map((file) => ({ name: file.name, type: file.type, size: file.size })),
    label,
  );
  if (!signed?.uploads?.length) {
    return { failed: files.length, error: signed?.error ?? "Could not start the upload." };
  }
  const uploads = signed.uploads;

  const done: string[] = [];
  let next = 0;
  async function worker() {
    while (next < uploads.length) {
      const index = next++;
      const ok = await putFile(uploads[index].uploadUrl, files[index], (percent) =>
        onProgress(index, percent),
      );
      if (ok) done.push(uploads[index].id);
      else onProgress(index, -1);
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, uploads.length) }, worker));

  if (!done.length) return { failed: files.length };
  const confirmed = await confirm(done);
  if (confirmed?.error) return { failed: files.length, error: confirmed.error };
  return { failed: files.length - (confirmed?.confirmed ?? 0) };
}
