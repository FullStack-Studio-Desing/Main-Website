"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MessageSquarePlus } from "lucide-react";
import { TicketForm } from "@/components/studio/tickets/TicketForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ProjectRecord } from "@/lib/portal/types";

type ProjectOption = Pick<ProjectRecord, "id" | "name" | "status">;

/** The new-ticket form in a dialog. `trigger` is the element that opens it. */
export function NewTicketDialog({
  projects,
  projectId,
  trigger,
}: {
  projects: ProjectOption[];
  projectId?: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="studio-app max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New support ticket</DialogTitle>
          <DialogDescription>
            Pick the project and tell us what you need. It lands on the project&apos;s task list and
            the studio gets an email right away.
          </DialogDescription>
        </DialogHeader>
        <TicketForm
          projects={projects}
          defaults={projectId ? { projectId } : undefined}
          bare
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Round icon button fixed bottom-right on every portal page. */
export function NewTicketFab({ projects }: { projects: ProjectOption[] }) {
  const pathname = usePathname();
  // Hidden where the full-page ticket form is open, or where a sticky save bar sits bottom-right.
  if (pathname === "/portal/tickets/new" || pathname === "/portal/company/edit") return null;

  return (
    <NewTicketDialog
      projects={projects}
      trigger={
        <Button
          type="button"
          size="icon"
          title="New ticket"
          aria-label="Open a new support ticket"
          className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-5 z-40 size-[52px] rounded-full shadow-lg shadow-black/25 transition-transform hover:scale-105 active:scale-95 lg:bottom-6 lg:right-6 [&_svg]:size-6"
        >
          <MessageSquarePlus />
        </Button>
      }
    />
  );
}
