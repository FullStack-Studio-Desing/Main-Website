"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Download,
  Eye,
  EyeOff,
  FileText,
  MoreHorizontal,
  Trash2,
  Upload,
} from "lucide-react";
import {
  deleteProjectContract,
  setProjectContractVisibility,
} from "@/lib/portal/contract-actions";
import {
  CONTRACT_ACCEPT,
  formatContractBytes,
  validateContractMeta,
} from "@/lib/portal/contract-limits";
import { uploadProjectContracts } from "@/lib/portal/contract-upload-client";
import { formatDate } from "@/lib/portal/format";
import type { ProjectContractRecord } from "@/lib/portal/types";
import { ConfirmDelete } from "@/components/studio/project/ConfirmDelete";
import { EmptyState, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

export function ContractsPanel({
  projectId,
  contracts,
  editable = true,
}: {
  projectId: string;
  contracts: ProjectContractRecord[];
  editable?: boolean;
}) {
  return (
    <div className="space-y-8">
      {editable ? <ContractUploader projectId={projectId} /> : null}
      {contracts.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title={editable ? "No contracts yet" : "No contracts shared"}
          description={
            editable
              ? "Upload PDFs (or Word/images) for MSAs, SOWs, and signed agreements."
              : "Contracts shared by the studio will show up here."
          }
        />
      ) : (
        <SectionCard
          title="Stored contracts"
          description={
            editable
              ? "PDFs open inline. Toggle client visibility per file."
              : "Download or open the agreements for this project."
          }
        >
          <ul className="divide-y divide-border">
            {contracts.map((contract) => (
              <ContractRow key={contract.id} contract={contract} editable={editable} />
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}

function ContractUploader({ projectId }: { projectId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList?.length || busy) return;
    const files = Array.from(fileList);
    const validation = validateContractMeta(
      files.map((file) => ({ name: file.name, type: file.type, size: file.size })),
    );
    if (validation) {
      setError(validation);
      return;
    }

    setError(null);
    setBusy(true);
    setProgress(files.map(() => 0));

    const result = await uploadProjectContracts(
      projectId,
      files,
      (index, percent) => {
        setProgress((prev) => {
          if (!prev) return prev;
          const next = [...prev];
          next[index] = percent;
          return next;
        });
      },
      label.trim() || null,
    );

    setBusy(false);
    setProgress(null);
    if (inputRef.current) inputRef.current.value = "";

    if (result.error || result.failed > 0) {
      setError(result.error ?? `${result.failed} file${result.failed === 1 ? "" : "s"} failed.`);
      return;
    }

    setLabel("");
    toast.success(files.length === 1 ? "Contract uploaded" : "Contracts uploaded");
    router.refresh();
  }

  return (
    <SectionCard
      title="Upload contract"
      description="Mostly PDFs. Max 25 MB each, up to 5 at a time."
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="contract-label">Label (optional)</Label>
          <Input
            id="contract-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={140}
            placeholder="e.g. Master service agreement"
            disabled={busy}
          />
        </div>

        <div
          className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center"
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }}
          onDrop={(event) => {
            event.preventDefault();
            void handleFiles(event.dataTransfer.files);
          }}
        >
          <Upload className="size-5 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Drop PDF here, or browse</p>
            <p className="text-xs text-muted-foreground">PDF, Word, or image</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? "Uploading…" : "Choose files"}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={CONTRACT_ACCEPT}
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(event) => void handleFiles(event.target.files)}
          />
        </div>

        {progress ? (
          <div className="space-y-2">
            {progress.map((value, index) => (
              <Progress
                key={index}
                value={value < 0 ? 0 : value}
                className={value < 0 ? "opacity-40" : undefined}
              />
            ))}
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </SectionCard>
  );
}

function ContractRow({
  contract,
  editable,
}: {
  contract: ProjectContractRecord;
  editable: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const href = contract.download_url ?? `#`;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
          <FileText className="size-4" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
            >
              {contract.label || contract.file_name}
            </a>
            {editable ? (
              <Badge variant={contract.visible_to_client ? "secondary" : "outline"}>
                {contract.visible_to_client ? "Client can view" : "Internal"}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {contract.label ? `${contract.file_name} · ` : null}
            {formatContractBytes(contract.size_bytes)} · {formatDate(contract.created_at)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:shrink-0">
        <Button asChild variant="outline" size="sm">
          <a href={href} target="_blank" rel="noreferrer">
            <Download className="size-3.5" />
            Open
          </a>
        </Button>

        {editable ? (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8" disabled={pending}>
                  <MoreHorizontal className="size-4" />
                  <span className="sr-only">Contract actions</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="studio-app w-48">
                <DropdownMenuItem
                  disabled={pending}
                  onSelect={() =>
                    startTransition(async () => {
                      const result = await setProjectContractVisibility(
                        contract.id,
                        !contract.visible_to_client,
                      );
                      if (result?.error) {
                        toast.error(result.error);
                        return;
                      }
                      toast.success(
                        contract.visible_to_client ? "Hidden from client" : "Visible to client",
                      );
                      router.refresh();
                    })
                  }
                >
                  {contract.visible_to_client ? (
                    <>
                      <EyeOff className="size-4" />
                      Hide from client
                    </>
                  ) : (
                    <>
                      <Eye className="size-4" />
                      Show to client
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onSelect={() => setConfirmOpen(true)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <ConfirmDelete
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              title="Delete this contract?"
              description={`“${contract.label || contract.file_name}” will be removed from the project and file storage.`}
              action={async () => {
                const result = await deleteProjectContract(contract.id);
                if (!result?.error) router.refresh();
                return result;
              }}
              successMessage="Contract deleted"
            />
          </>
        ) : null}
      </div>
    </li>
  );
}
