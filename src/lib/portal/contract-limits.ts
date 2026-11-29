/** Upload limits for project contracts (PDF-first). */

export const MAX_CONTRACT_FILES = 5;
export const MAX_CONTRACT_BYTES = 26_214_400;

export const CONTRACT_ALLOWED_EXT = /\.(pdf|docx?|png|jpe?g|webp)$/i;

/** Value for the file input `accept` attribute. */
export const CONTRACT_ACCEPT =
  ".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,application/pdf";

export type ContractUploadMeta = { name: string; type: string; size: number };

export function sanitizeContractFileName(name: string) {
  const base = name.split(/[/\\]/).pop() ?? "contract.pdf";
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120);
  return cleaned || "contract.pdf";
}

export function contractContentType(type: string | undefined, fileName: string) {
  const trimmed = type?.trim();
  if (trimmed) return trimmed;
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".doc")) return "application/msword";
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
}

export function validateContractFile(file: ContractUploadMeta): string | null {
  if (file.size <= 0 || file.size > MAX_CONTRACT_BYTES) {
    return `${file.name} is too large. The limit is 25 MB per file.`;
  }
  if (!CONTRACT_ALLOWED_EXT.test(file.name.toLowerCase())) {
    return `${file.name} is not an allowed contract type. Use PDF, Word, or an image.`;
  }
  if (file.type && file.type.includes("javascript")) {
    return `${file.name} is not an allowed file type.`;
  }
  return null;
}

export function validateContractMeta(files: ContractUploadMeta[]): string | null {
  if (!files.length) return "Pick at least one file.";
  if (files.length > MAX_CONTRACT_FILES) {
    return `Upload up to ${MAX_CONTRACT_FILES} files at a time.`;
  }
  for (const file of files) {
    const error = validateContractFile(file);
    if (error) return error;
  }
  return null;
}

export function formatContractBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
