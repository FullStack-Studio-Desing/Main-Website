"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  Bell,
  CalendarPlus,
  CheckCheck,
  CreditCard,
  FileSignature,
  LifeBuoy,
  Mail,
  MessageCircle,
  MessageSquareReply,
  Wallet,
} from "lucide-react";
import { relativeTime } from "@/components/studio/project/labels";
import { ToneIcon } from "@/components/studio/ui";
import type { Tone } from "@/components/studio/portal/tones";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/portal/notification-actions";
import type { AdminInbox, AdminNotification, AdminNotificationKind } from "@/lib/portal/notification-queries";
import { cn } from "@/lib/utils";

const POLL_MS = 45_000;

type Inbox = {
  items: AdminNotification[];
  unread: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  refresh: () => void;
};

const InboxContext = createContext<Inbox | null>(null);

export function useAdminInbox() {
  return useContext(InboxContext);
}

/** Holds the admin's inbox, polls for new client activity, and toasts what arrives. */
export function AdminNotificationsProvider({ initial, children }: { initial: AdminInbox; children: ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState(initial.items);
  const [unread, setUnread] = useState(initial.unread);
  const seen = useRef(new Set(initial.items.map((item) => item.id)));

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as AdminInbox;
      const fresh = next.items.filter((item) => !seen.current.has(item.id) && !item.read_at);
      for (const item of next.items) seen.current.add(item.id);
      // Newest first; one toast per poll so a burst doesn't stack up.
      if (fresh[0]) {
        const path = fresh[0].path;
        toast(fresh[0].title, {
          description: fresh.length > 1 ? `+${fresh.length - 1} more` : fresh[0].body,
          action: path ? { label: "Open", onClick: () => router.push(path) } : undefined,
        });
      }
      setItems(next.items);
      setUnread(next.unread);
    } catch {
      // Offline or signed out; try again next tick.
    }
  }, [router]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  const markRead = useCallback((id: string) => {
    let changed = false;
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id || item.read_at) return item;
        changed = true;
        return { ...item, read_at: new Date().toISOString() };
      }),
    );
    if (changed) setUnread((count) => Math.max(0, count - 1));
    void markNotificationRead(id);
  }, []);

  const markAllRead = useCallback(() => {
    const now = new Date().toISOString();
    setItems((current) => current.map((item) => (item.read_at ? item : { ...item, read_at: now })));
    setUnread(0);
    void markAllNotificationsRead();
  }, []);

  return (
    <InboxContext.Provider value={{ items, unread, markRead, markAllRead, refresh: () => void refresh() }}>
      {children}
    </InboxContext.Provider>
  );
}

/** Bell with the unread count; opens the latest client activity. */
export function NotificationBell({ className, align = "end" }: { className?: string; align?: "start" | "end" }) {
  const inbox = useAdminInbox();
  const [open, setOpen] = useState(false);
  if (!inbox) return null;
  const { items, unread, refresh, markAllRead } = inbox;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) refresh();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
          className={cn(
            "relative flex size-9 items-center justify-center rounded-full transition-colors hover:bg-foreground/[0.06]",
            className,
          )}
        >
          <Bell className="size-[18px]" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-rose-500 px-1 text-[10px] font-bold tabular-nums text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={8}
        className="studio-app w-[min(calc(100vw-2rem),24rem)] overflow-hidden rounded-[20px] p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <p className="text-[15px] font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">{unread ? `${unread} unread` : "All caught up"}</p>
          </div>
          {unread ? (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </button>
          ) : null}
        </div>
        <div className="max-h-[min(70dvh,28rem)] overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <ToneIcon icon={<Bell />} tone="slate" size="lg" />
              <p className="text-sm font-medium">No notifications yet</p>
              <p className="text-xs text-muted-foreground">New tickets, replies, payments, and requests from clients show up here.</p>
            </div>
          ) : (
            <NotificationList items={items.slice(0, 12)} onNavigate={() => setOpen(false)} />
          )}
        </div>
        <Link
          href="/admin/notifications"
          onClick={() => setOpen(false)}
          className="block border-t px-4 py-3 text-center text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
        >
          See all activity
        </Link>
      </PopoverContent>
    </Popover>
  );
}

const fallbackLook = { icon: <Bell />, tone: "slate" as Tone, label: "Other" };

const kindLook: Record<AdminNotificationKind, { icon: ReactNode; tone: Tone; label: string }> = {
  ticket_opened: { icon: <LifeBuoy />, tone: "violet", label: "Tickets" },
  ticket_reply: { icon: <MessageSquareReply />, tone: "amber", label: "Replies" },
  meeting_request: { icon: <CalendarPlus />, tone: "sky", label: "Meetings" },
  payment: { icon: <CreditCard />, tone: "emerald", label: "Payments" },
  contract: { icon: <FileSignature />, tone: "violet", label: "Contracts" },
  feedback: { icon: <MessageCircle />, tone: "amber", label: "Feedback" },
  card: { icon: <Wallet />, tone: "slate", label: "Cards" },
  email: { icon: <Mail />, tone: "sky", label: "Email" },
};

function lookFor(kind: string | null | undefined) {
  if (!kind) return fallbackLook;
  return kindLook[kind as AdminNotificationKind] ?? fallbackLook;
}

export function notificationKindLabel(kind: AdminNotificationKind) {
  return lookFor(kind).label;
}

/** Rows shared by the bell and the notifications page. Opening one marks it read. */
export function NotificationList({ items, onNavigate }: { items: AdminNotification[]; onNavigate?: () => void }) {
  const inbox = useAdminInbox();
  const router = useRouter();
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const look = lookFor(item.kind);
        const unread = !item.read_at;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => {
                inbox?.markRead(item.id);
                onNavigate?.();
                if (item.path) router.push(item.path);
              }}
              className={cn(
                "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                unread && "bg-sky-500/[0.04]",
              )}
            >
              <ToneIcon icon={look.icon} tone={look.tone} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("line-clamp-2 text-sm leading-snug", unread ? "font-semibold" : "font-medium text-muted-foreground")}>
                    {item.title}
                  </span>
                  <time dateTime={item.created_at} className="shrink-0 text-[11px] text-muted-foreground">
                    {relativeTime(item.created_at)}
                  </time>
                </span>
                <span className="line-clamp-2 block text-xs text-muted-foreground">{item.body}</span>
              </span>
              {unread ? <span aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-sky-500" /> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
