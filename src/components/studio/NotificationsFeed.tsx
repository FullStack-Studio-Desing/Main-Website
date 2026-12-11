"use client";

import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { NotificationList, notificationKindLabel, useAdminInbox } from "@/components/studio/NotificationBell";
import { PillFilter } from "@/components/studio/PillFilter";
import { EmptyState, GroupHeader } from "@/components/studio/ui";
import type { AdminNotification, AdminNotificationKind } from "@/lib/portal/notification-queries";

type Filter = "all" | "unread" | AdminNotificationKind;

const kinds: AdminNotificationKind[] = [
  "ticket_opened",
  "ticket_reply",
  "meeting_request",
  "payment",
  "contract",
  "feedback",
  "card",
  "email",
];

/** Full notification history: filters by state and kind, grouped by day. */
export function NotificationsFeed({ items: initial }: { items: AdminNotification[] }) {
  const inbox = useAdminInbox();
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const unread = items.filter((item) => !item.read_at).length;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Bell />}
        title="No notifications yet"
        description="When a client opens a ticket, replies, requests a meeting, pays, signs a contract, or leaves feedback, it shows up here."
      />
    );
  }

  const shown = items.filter((item) =>
    filter === "all" ? true : filter === "unread" ? !item.read_at : item.kind === filter,
  );
  const groups: { day: string; items: AdminNotification[] }[] = [];
  for (const item of shown) {
    const day = dayLabel(item.created_at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillFilter
          className="min-w-0 flex-1"
          options={[
            { value: "all", label: "All", count: items.length },
            { value: "unread", label: "Unread", count: unread },
            ...kinds
              .map((kind) => ({
                value: kind,
                label: notificationKindLabel(kind),
                count: items.filter((item) => item.kind === kind).length,
              }))
              .filter((option) => option.count > 0),
          ]}
          value={filter}
          onChange={setFilter}
        />
        {unread ? (
          <button
            type="button"
            onClick={() => {
              const now = new Date().toISOString();
              setItems((current) => current.map((item) => (item.read_at ? item : { ...item, read_at: now })));
              inbox?.markAllRead();
            }}
            className="flex h-[34px] items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors hover:bg-muted"
          >
            <CheckCheck className="size-4" />
            Mark all read
          </button>
        ) : null}
      </div>

      {groups.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        groups.map((group) => (
          <div key={group.day} className="space-y-2.5">
            <GroupHeader label={group.day} detail={`${group.items.length}`} />
            <div className="overflow-hidden rounded-[20px] border bg-card shadow-sm dark:shadow-none">
              <NotificationList items={group.items} />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function dayLabel(iso: string) {
  const fmt = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(date);
  const day = fmt(new Date(iso));
  const today = fmt(new Date());
  const yesterday = fmt(new Date(Date.now() - 86_400_000));
  if (day === today) return "Today";
  if (day === yesterday) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}
