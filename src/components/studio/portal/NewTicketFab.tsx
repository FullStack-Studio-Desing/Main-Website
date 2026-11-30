"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { TicketForm } from "@/components/studio/tickets/TicketForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProjectRecord } from "@/lib/portal/types";

/** Bottom-right "New ticket" button on every portal page. Opens the ticket form in a dialog. */
export function NewTicketFab({ projects }: { projects: Pick<ProjectRecord, "id" | "name" | "status">[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The full-page form is already open there.
  if (pathname === "/portal/tickets/new") return null;

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 h-12 gap-2 rounded-full px-5 shadow-lg shadow-black/20 sm:bottom-6 sm:right-6"
        aria-label="Open a new support ticket"
      >
        <Plus className="size-5" />
        <span className="hidden sm:inline">New ticket</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="studio-app max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New support ticket</DialogTitle>
            <DialogDescription>
              Pick the project and tell us what you need. It lands on the project&apos;s task list and
              the studio gets an email right away.
            </DialogDescription>
          </DialogHeader>
          <TicketForm projects={projects} bare onCreated={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
