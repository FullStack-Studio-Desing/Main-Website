"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { markThreadRead } from "@/lib/portal/email-actions";

/** Opening a conversation marks it read (once), then refreshes so the nav badge drops. */
export function MarkThreadRead({ threadId }: { threadId: string }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    markThreadRead(threadId)
      .then(() => router.refresh())
      .catch(() => undefined);
  }, [threadId, router]);
  return null;
}
