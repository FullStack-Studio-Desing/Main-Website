"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  Check,
  Columns3,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  HelpCircle,
  LayoutGrid,
  List,
  MapPin,
  Paperclip,
  Pencil,
  Phone,
  Repeat,
  Settings,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import {
  attendeeResponseLabel,
  buildCalendarGrid,
  buildCalendarWeek,
  calendarHref,
  calendarMonthLabel,
  calendarWeekLabel,
  calendarWeekdayLabels,
  eventDayKey,
  eventRangeLabel,
  eventTimeLabel,
  formatCalendarDateTime,
  formatCalendarMonthKey,
  formatDayHeadingPublic,
  formatDayNumber,
  formatWeekdayHeading,
  parseCalendarMonth,
  parseCalendarView,
  parseCalendarWeekStart,
  shiftCalendarMonth,
  shiftCalendarWeek,
  simplifyRecurrence,
  sortUpcomingEvents,
  type CalendarDayCell,
  type CalendarView,
} from "@/lib/portal/calendar-grid";
import {
  deleteGoogleCalendarEventAction,
  respondToGoogleCalendarEventAction,
  updateGoogleCalendarEventAction,
} from "@/lib/portal/google-calendar-actions";
import type {
  CalendarCardState,
  GoogleCalendarEvent,
  GoogleEventResponse,
} from "@/lib/portal/google-calendar-types";
import { CreateMeetingForm } from "@/components/studio/CreateMeetingForm";
import { FormDialog } from "@/components/studio/FormDialog";
import { EmptyState, Field, SectionCard } from "@/components/studio/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type { CalendarCardState };

export function GoogleCalendarCard({
  state,
  notice,
  monthKey,
  weekKey,
  view: viewProp = "week",
}: {
  state: CalendarCardState;
  notice?: string | null;
  /** YYYY-MM currently shown in month view. */
  monthKey?: string;
  /** Sunday YYYY-MM-DD for week columns view. */
  weekKey?: string;
  view?: CalendarView;
}) {
  const router = useRouter();
  const [meetingKey, setMeetingKey] = useState(0);
  const [selected, setSelected] = useState<GoogleCalendarEvent | null>(null);
  const [dayEvents, setDayEvents] = useState<{
    date: string;
    events: GoogleCalendarEvent[];
  } | null>(null);
  const view = parseCalendarView(viewProp);
  const { year, month } = parseCalendarMonth(monthKey);
  const resolvedMonthKey = formatCalendarMonthKey(year, month);
  const resolvedWeekKey = parseCalendarWeekStart(weekKey);
  const monthCells =
    state.status === "connected" && view === "month"
      ? buildCalendarGrid(year, month, state.events)
      : [];
  const weekCells =
    state.status === "connected" && view === "week"
      ? buildCalendarWeek(resolvedWeekKey, state.events)
      : [];
  const listEvents =
    state.status === "connected" && view === "list"
      ? sortUpcomingEvents(state.events)
      : [];

  useEffect(() => {
    if (!notice) return;
    if (notice === "connected") toast.success("Google Calendar connected");
    else if (notice.startsWith("error:")) {
      toast.error(calendarErrorMessage(notice.slice("error:".length)));
    }
    router.replace(
      calendarHref({
        view,
        monthKey: resolvedMonthKey,
        weekKey: resolvedWeekKey,
      }),
      { scroll: false },
    );
  }, [notice, router, view, resolvedMonthKey, resolvedWeekKey]);

  if (state.status === "not_configured" || state.status === "schema") {
    return (
      <SectionCard
        title="Calendar"
        description="Connect Google Calendar in Config to see events and create Meet calls."
        action={
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/config">
              <Settings className="size-3.5" />
              Open Config
            </Link>
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">
          {state.status === "schema"
            ? "Run the Google Calendar SQL migration, then connect in Config."
            : "Add Google OAuth env vars on the server, then connect in Config."}
        </p>
      </SectionCard>
    );
  }

  if (state.status === "error") {
    return (
      <SectionCard
        title="Calendar"
        description="Could not load events."
        action={
          <Button asChild size="sm">
            <Link href="/admin/config">Open Config</Link>
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">
          {state.message ?? "Something went wrong talking to Google. Reconnect in Config."}
        </p>
      </SectionCard>
    );
  }

  if (state.status === "not_connected") {
    return (
      <SectionCard
        title="Calendar"
        description="See your agenda and create Google Meet meetings from here."
        action={
          <Button asChild size="sm">
            <Link href="/admin/config">
              <Settings className="size-3.5" />
              Connect in Config
            </Link>
          </Button>
        }
      >
        <EmptyState
          icon={<CalendarDays />}
          title="Not connected"
          description="Connect Google Calendar once in Config, then schedule Meet calls and invite guests from this dashboard."
          action={
            <Button asChild>
              <Link href="/admin/config">Open Config</Link>
            </Button>
          }
        />
      </SectionCard>
    );
  }

  const prevMonth = shiftCalendarMonth(year, month, -1);
  const nextMonth = shiftCalendarMonth(year, month, 1);
  const prevMonthKey = formatCalendarMonthKey(prevMonth.year, prevMonth.month);
  const nextMonthKey = formatCalendarMonthKey(nextMonth.year, nextMonth.month);
  const prevWeekKey = shiftCalendarWeek(resolvedWeekKey, -1);
  const nextWeekKey = shiftCalendarWeek(resolvedWeekKey, 1);

  const navLabel =
    view === "week"
      ? calendarWeekLabel(resolvedWeekKey)
      : view === "list"
        ? "Upcoming"
        : calendarMonthLabel(year, month);

  return (
    <SectionCard
      title="Calendar"
      description={state.googleEmail}
      action={
        <div className="flex flex-wrap items-center gap-1">
          <FormDialog
            key={meetingKey}
            trigger="New meeting"
            title="New meeting"
            description="Creates a Google Calendar event with an optional Meet link and guest invites."
            size="sm"
          >
            <CreateMeetingForm onSuccess={() => setMeetingKey((key) => key + 1)} />
          </FormDialog>
          <ViewSwitcher
            view={view}
            monthKey={resolvedMonthKey}
            weekKey={resolvedWeekKey}
          />
          {view !== "list" ? (
            <div className="mr-1 flex items-center gap-1">
              <Button asChild variant="outline" size="icon" className="size-8">
                <Link
                  href={calendarHref({
                    view,
                    monthKey: view === "month" ? prevMonthKey : resolvedMonthKey,
                    weekKey: view === "week" ? prevWeekKey : resolvedWeekKey,
                  })}
                  aria-label={view === "week" ? "Previous week" : "Previous month"}
                >
                  <ChevronLeft className="size-4" />
                </Link>
              </Button>
              <p className="min-w-[9.5rem] text-center text-sm font-medium tabular-nums text-foreground">
                {navLabel}
              </p>
              <Button asChild variant="outline" size="icon" className="size-8">
                <Link
                  href={calendarHref({
                    view,
                    monthKey: view === "month" ? nextMonthKey : resolvedMonthKey,
                    weekKey: view === "week" ? nextWeekKey : resolvedWeekKey,
                  })}
                  aria-label={view === "week" ? "Next week" : "Next month"}
                >
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            </div>
          ) : (
            <p className="mr-2 text-sm font-medium text-foreground">{navLabel}</p>
          )}
        </div>
      }
    >
      {view === "month" ? (
        <MonthGridView
          cells={monthCells}
          onSelect={setSelected}
          onShowDay={setDayEvents}
        />
      ) : null}
      {view === "week" ? (
        <WeekColumnsView cells={weekCells} onSelect={setSelected} />
      ) : null}
      {view === "list" ? (
        <UpcomingListView events={listEvents} onSelect={setSelected} />
      ) : null}

      <EventDetailsDialog
        event={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        onEventUpdated={setSelected}
        onEventDeleted={() => setSelected(null)}
      />

      <Dialog
        open={Boolean(dayEvents)}
        onOpenChange={(open) => {
          if (!open) setDayEvents(null);
        }}
      >
        <DialogContent className="studio-app sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dayEvents ? formatDayTitle(dayEvents.date) : "Events"}
            </DialogTitle>
            <DialogDescription>
              {dayEvents
                ? `${dayEvents.events.length} event${dayEvents.events.length === 1 ? "" : "s"}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {dayEvents?.events.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 rounded-md border px-3 py-2 text-left hover:bg-muted/50"
                  onClick={() => {
                    setDayEvents(null);
                    setSelected(event);
                  }}
                >
                  <span className="min-w-0 truncate text-sm font-medium text-foreground">
                    {event.title}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {eventTimeLabel(event)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}

function ViewSwitcher({
  view,
  monthKey,
  weekKey,
}: {
  view: CalendarView;
  monthKey: string;
  weekKey: string;
}) {
  const options: { id: CalendarView; label: string; icon: ReactNode }[] = [
    { id: "week", label: "Days", icon: <Columns3 className="size-3.5" /> },
    { id: "month", label: "Month", icon: <LayoutGrid className="size-3.5" /> },
    { id: "list", label: "List", icon: <List className="size-3.5" /> },
  ];
  return (
    <div className="mr-1 flex rounded-md border p-0.5">
      {options.map((option) => (
        <Button
          key={option.id}
          asChild
          variant={view === option.id ? "secondary" : "ghost"}
          size="sm"
          className="h-7 gap-1 px-2"
        >
          <Link
            href={calendarHref({ view: option.id, monthKey, weekKey })}
            aria-current={view === option.id ? "page" : undefined}
          >
            {option.icon}
            <span className="hidden sm:inline">{option.label}</span>
          </Link>
        </Button>
      ))}
    </div>
  );
}

function MonthGridView({
  cells,
  onSelect,
  onShowDay,
}: {
  cells: CalendarDayCell[];
  onSelect: (event: GoogleCalendarEvent) => void;
  onShowDay: (value: { date: string; events: GoogleCalendarEvent[] }) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[40rem]">
        <div className="mb-2 grid grid-cols-7 gap-px">
          {calendarWeekdayLabels().map((label) => (
            <div
              key={label}
              className="px-2 py-1 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border">
          {cells.map((cell) => (
            <div
              key={cell.date}
              className={cn(
                "min-h-[6.5rem] bg-background p-1.5 sm:min-h-[7.5rem] sm:p-2",
                !cell.inMonth && "bg-muted/40",
                cell.isToday && "ring-1 ring-inset ring-foreground/20",
              )}
            >
              <div className="mb-1 flex items-center justify-between gap-1">
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                    cell.isToday
                      ? "bg-foreground font-semibold text-background"
                      : cell.inMonth
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  {formatDayNumber(cell.date)}
                </span>
              </div>
              <DayEventChips
                cell={cell}
                limit={3}
                onSelect={onSelect}
                onShowDay={onShowDay}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WeekColumnsView({
  cells,
  onSelect,
}: {
  cells: CalendarDayCell[];
  onSelect: (event: GoogleCalendarEvent) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[56rem] grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border">
        {cells.map((cell) => (
          <div
            key={cell.date}
            className={cn(
              "min-h-[22rem] bg-background p-2",
              cell.isToday && "ring-1 ring-inset ring-foreground/20",
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2 border-b pb-1.5">
              <p className="text-xs font-medium text-foreground">
                <span className="text-muted-foreground">
                  {formatWeekdayHeading(cell.date)}
                </span>{" "}
                <span
                  className={cn(
                    "tabular-nums",
                    cell.isToday && "rounded-full bg-foreground px-1.5 py-0.5 text-background",
                  )}
                >
                  {formatDayNumber(cell.date)}
                </span>
              </p>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {cell.events.length}
              </span>
            </div>
            {cell.events.length === 0 ? (
              <p className="text-xs text-muted-foreground">No events</p>
            ) : (
              <ul className="space-y-2">
                {cell.events.map((event) => (
                  <li key={event.id}>
                    <button
                      type="button"
                      className="w-full rounded-md border bg-muted/40 px-2 py-2 text-left hover:bg-muted/70"
                      onClick={() => onSelect(event)}
                    >
                      <p className="text-[11px] font-medium tabular-nums text-muted-foreground">
                        {eventTimeLabel(event)}
                      </p>
                      <p className="mt-0.5 text-sm font-medium leading-snug text-foreground">
                        {event.title}
                      </p>
                      {event.location ? (
                        <p className="mt-1 truncate text-[11px] text-muted-foreground">
                          {event.location}
                        </p>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function UpcomingListView({
  events,
  onSelect,
}: {
  events: GoogleCalendarEvent[];
  onSelect: (event: GoogleCalendarEvent) => void;
}) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays />}
        title="Nothing upcoming"
        description="No events in the next several weeks."
      />
    );
  }

  const groups: { day: string; events: GoogleCalendarEvent[] }[] = [];
  for (const event of events) {
    const day = eventDayKey(event);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.events.push(event);
    else groups.push({ day, events: [event] });
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      {groups.map((group) => (
        <div key={group.day}>
          <p className="bg-muted/40 px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {formatDayHeadingPublic(group.day)}
          </p>
          <ul className="divide-y divide-border">
            {group.events.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left hover:bg-muted/40"
                  onClick={() => onSelect(event)}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{event.title}</p>
                    {event.location ? (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {event.location}
                      </p>
                    ) : null}
                    {event.attendees.length > 0 ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {event.attendees.length} guest
                        {event.attendees.length === 1 ? "" : "s"}
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-medium tabular-nums text-foreground">
                      {eventTimeLabel(event)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {event.busy ? "Busy" : "Free"}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function DayEventChips({
  cell,
  limit,
  onSelect,
  onShowDay,
}: {
  cell: CalendarDayCell;
  limit: number;
  onSelect: (event: GoogleCalendarEvent) => void;
  onShowDay: (value: { date: string; events: GoogleCalendarEvent[] }) => void;
}) {
  return (
    <ul className="space-y-1">
      {cell.events.slice(0, limit).map((event) => (
        <li key={event.id}>
          <button
            type="button"
            className="block w-full truncate rounded-sm bg-muted px-1.5 py-0.5 text-left text-[11px] leading-tight text-foreground hover:bg-muted/80"
            title={`${eventTimeLabel(event)} · ${event.title}`}
            onClick={() => onSelect(event)}
          >
            <span className="font-medium tabular-nums text-muted-foreground">
              {event.allDay ? "All day" : eventTimeLabel(event)}
            </span>{" "}
            {event.title}
          </button>
        </li>
      ))}
      {cell.events.length > limit ? (
        <li>
          <button
            type="button"
            className="w-full px-1 text-left text-[11px] text-muted-foreground hover:text-foreground"
            onClick={() => onShowDay({ date: cell.date, events: cell.events })}
          >
            +{cell.events.length - limit} more
          </button>
        </li>
      ) : null}
    </ul>
  );
}

function EventDetailsDialog({
  event,
  onOpenChange,
  onEventUpdated,
  onEventDeleted,
}: {
  event: GoogleCalendarEvent | null;
  onOpenChange: (open: boolean) => void;
  onEventUpdated: (event: GoogleCalendarEvent) => void;
  onEventDeleted: () => void;
}) {
  const router = useRouter();
  const [rsvpPending, startRsvp] = useTransition();
  const [mutatePending, startMutate] = useTransition();
  const [editing, setEditing] = useState(false);
  const description = event?.description ? stripHtml(event.description) : null;
  const video =
    event?.conference.find((entry) => entry.type === "video") ||
    (event?.hangoutLink
      ? {
          type: "video" as const,
          label: "Google Meet",
          uri: event.hangoutLink,
          pin: null,
        }
      : null);
  const phoneEntries = event?.conference.filter((entry) => entry.type === "phone") ?? [];
  const otherConference =
    event?.conference.filter(
      (entry) => entry.type !== "video" && entry.type !== "phone" && entry.uri !== video?.uri,
    ) ?? [];
  const recurrence = event ? simplifyRecurrence(event.recurrence) : [];
  const created = formatCalendarDateTime(event?.createdAt);
  const updated = formatCalendarDateTime(event?.updatedAt);
  const organizer =
    event?.organizerName || event?.organizerEmail
      ? [event.organizerName, event.organizerEmail].filter(Boolean).join(" · ")
      : null;
  const creator =
    event?.creatorName || event?.creatorEmail
      ? [event.creatorName, event.creatorEmail].filter(Boolean).join(" · ")
      : null;
  const myInvite = event?.attendees.find((person) => person.self) ?? null;
  const editDefaults = event ? eventEditDefaults(event) : null;

  useEffect(() => {
    setEditing(false);
  }, [event?.id]);

  function respond(response: GoogleEventResponse) {
    if (!event) return;
    startRsvp(async () => {
      const result = await respondToGoogleCalendarEventAction(event.id, response);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result?.notice ?? "Response saved");
      onEventUpdated({
        ...event,
        attendees: event.attendees.map((person) =>
          person.self ? { ...person, response } : person,
        ),
      });
      router.refresh();
    });
  }

  function saveEdit(formData: FormData) {
    if (!event) return;
    startMutate(async () => {
      const result = await updateGoogleCalendarEventAction({
        eventId: event.id,
        title: String(formData.get("title") ?? ""),
        description: String(formData.get("description") ?? ""),
        location: String(formData.get("location") ?? ""),
        date: String(formData.get("date") ?? ""),
        startTime: String(formData.get("start_time") ?? ""),
        endTime: String(formData.get("end_time") ?? ""),
        endDate: String(formData.get("end_date") ?? ""),
        allDay: event.allDay,
        guests: String(formData.get("guests") ?? ""),
        timeZone:
          String(formData.get("time_zone") ?? "").trim() ||
          event.startTimeZone ||
          Intl.DateTimeFormat().resolvedOptions().timeZone ||
          "UTC",
      });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result?.notice ?? "Event updated");
      if (result.event) onEventUpdated(result.event);
      setEditing(false);
      router.refresh();
    });
  }

  function removeEvent() {
    if (!event) return;
    startMutate(async () => {
      const result = await deleteGoogleCalendarEventAction(event.id);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result?.notice ?? "Event deleted");
      onEventDeleted();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={Boolean(event)}
      onOpenChange={(open) => {
        if (!open) setEditing(false);
        onOpenChange(open);
      }}
    >
      <DialogContent className="studio-app flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {event ? (
          <>
            <DialogHeader className="space-y-3 border-b px-6 py-5 text-left">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">{statusLabel(event.status)}</Badge>
                <Badge variant="outline">{event.busy ? "Busy" : "Free"}</Badge>
                {myInvite ? (
                  <Badge
                    variant={
                      myInvite.response === "accepted"
                        ? "secondary"
                        : myInvite.response === "declined"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    Your RSVP: {attendeeResponseLabel(myInvite.response)}
                  </Badge>
                ) : null}
                {event.visibility !== "default" && event.visibility !== "unknown" ? (
                  <Badge variant="outline">{visibilityLabel(event.visibility)}</Badge>
                ) : null}
                {event.recurring || recurrence.length > 0 ? (
                  <Badge variant="outline">Repeating</Badge>
                ) : null}
                {event.eventType && event.eventType !== "default" ? (
                  <Badge variant="outline">{eventTypeLabel(event.eventType)}</Badge>
                ) : null}
              </div>
              <DialogTitle className="text-xl leading-snug">
                {editing ? "Edit event" : event.title}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                {editing
                  ? "Changes sync to Google Calendar and notify guests."
                  : `${eventRangeLabel(event)}${event.startTimeZone ? ` · ${event.startTimeZone}` : ""}`}
              </DialogDescription>
            </DialogHeader>

            <ScrollArea className="max-h-[min(60dvh,32rem)] px-6">
              {editing && editDefaults ? (
                <form
                  id="edit-calendar-event"
                  className="grid gap-5 py-5 sm:grid-cols-2"
                  action={saveEdit}
                >
                  <input type="hidden" name="time_zone" value={editDefaults.timeZone} />
                  <Field label="Title" className="sm:col-span-2">
                    <Input
                      name="title"
                      required
                      maxLength={200}
                      defaultValue={editDefaults.title}
                    />
                  </Field>
                  {event.allDay ? (
                    <>
                      <Field label="Starts">
                        <Input name="date" type="date" required defaultValue={editDefaults.date} />
                      </Field>
                      <Field label="Ends">
                        <Input
                          name="end_date"
                          type="date"
                          required
                          defaultValue={editDefaults.endDate}
                        />
                      </Field>
                    </>
                  ) : (
                    <>
                      <Field label="Date">
                        <Input name="date" type="date" required defaultValue={editDefaults.date} />
                      </Field>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Starts">
                          <Input
                            name="start_time"
                            type="time"
                            required
                            defaultValue={editDefaults.startTime}
                          />
                        </Field>
                        <Field label="Ends">
                          <Input
                            name="end_time"
                            type="time"
                            required
                            defaultValue={editDefaults.endTime}
                          />
                        </Field>
                      </div>
                    </>
                  )}
                  <Field label="Location" className="sm:col-span-2">
                    <Input name="location" defaultValue={editDefaults.location} />
                  </Field>
                  <Field label="Guests" className="sm:col-span-2">
                    <Textarea
                      name="guests"
                      rows={3}
                      defaultValue={editDefaults.guests}
                      placeholder="one@email.com, two@email.com"
                      className="font-mono text-sm"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Comma or line-separated emails. Guests are notified of changes.
                    </p>
                  </Field>
                  <Field label="Notes" className="sm:col-span-2">
                    <Textarea
                      name="description"
                      rows={4}
                      defaultValue={editDefaults.description}
                    />
                  </Field>
                </form>
              ) : (
                <div className="space-y-5 py-5 text-sm">
                  {event.location ? (
                    <DetailRow icon={<MapPin className="size-4" />} label="Location">
                      {event.location}
                    </DetailRow>
                  ) : null}

                  {video || phoneEntries.length > 0 || otherConference.length > 0 ? (
                    <DetailRow icon={<Video className="size-4" />} label="Conference">
                      <div className="space-y-2">
                        {video?.uri ? (
                          <a
                            href={video.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
                          >
                            {video.label || "Join video call"}
                            <ExternalLink className="size-3.5" />
                          </a>
                        ) : null}
                        {phoneEntries.map((entry) => (
                          <div key={`${entry.uri}-${entry.label}`} className="flex items-start gap-2">
                            <Phone className="mt-0.5 size-3.5 text-muted-foreground" />
                            <div>
                              {entry.uri ? (
                                <a
                                  href={entry.uri}
                                  className="text-foreground underline-offset-4 hover:underline"
                                >
                                  {entry.label}
                                </a>
                              ) : (
                                <span>{entry.label}</span>
                              )}
                              {entry.pin ? (
                                <p className="text-xs text-muted-foreground">PIN {entry.pin}</p>
                              ) : null}
                            </div>
                          </div>
                        ))}
                        {otherConference.map((entry) => (
                          <div key={`${entry.uri}-${entry.label}`}>
                            {entry.uri ? (
                              <a
                                href={entry.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="underline-offset-4 hover:underline"
                              >
                                {entry.label}
                              </a>
                            ) : (
                              entry.label
                            )}
                          </div>
                        ))}
                      </div>
                    </DetailRow>
                  ) : null}

                  {organizer ? (
                    <DetailRow icon={<Users className="size-4" />} label="Organizer">
                      {organizer}
                    </DetailRow>
                  ) : null}

                  {creator && creator !== organizer ? (
                    <DetailRow icon={<Users className="size-4" />} label="Created by">
                      {creator}
                    </DetailRow>
                  ) : null}

                  {event.attendees.length > 0 ? (
                    <DetailRow
                      icon={<Users className="size-4" />}
                      label={`Guests (${event.attendees.length})`}
                    >
                      <ul className="divide-y divide-border rounded-md border">
                        {event.attendees.map((person) => (
                          <li
                            key={`${person.email ?? person.name}-${person.response}`}
                            className="flex items-start justify-between gap-3 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {person.name}
                                {person.self ? " (you)" : ""}
                                {person.organizer ? " · organizer" : ""}
                                {person.optional ? " · optional" : ""}
                              </p>
                              {person.email && person.email !== person.name ? (
                                <p className="truncate text-xs text-muted-foreground">
                                  {person.email}
                                </p>
                              ) : null}
                            </div>
                            <Badge
                              variant={
                                person.response === "accepted"
                                  ? "secondary"
                                  : person.response === "declined"
                                    ? "destructive"
                                    : "outline"
                              }
                              className="shrink-0"
                            >
                              {attendeeResponseLabel(person.response)}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </DetailRow>
                  ) : null}

                  {description ? (
                    <DetailRow icon={<FileText className="size-4" />} label="Description">
                      <p className="whitespace-pre-wrap text-muted-foreground">{description}</p>
                    </DetailRow>
                  ) : null}

                  {event.attachments.length > 0 ? (
                    <DetailRow
                      icon={<Paperclip className="size-4" />}
                      label={`Attachments (${event.attachments.length})`}
                    >
                      <ul className="space-y-1.5">
                        {event.attachments.map((file) => (
                          <li key={file.url}>
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                            >
                              {file.title}
                              <ExternalLink className="size-3.5" />
                            </a>
                            {file.mimeType ? (
                              <span className="ml-2 text-xs text-muted-foreground">
                                {file.mimeType}
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </DetailRow>
                  ) : null}

                  {recurrence.length > 0 ? (
                    <DetailRow icon={<Repeat className="size-4" />} label="Recurrence">
                      {recurrence.join(" · ")}
                    </DetailRow>
                  ) : event.recurring ? (
                    <DetailRow icon={<Repeat className="size-4" />} label="Recurrence">
                      Part of a repeating series
                    </DetailRow>
                  ) : null}

                  {created || updated ? (
                    <DetailRow icon={<Clock3 className="size-4" />} label="History">
                      <div className="space-y-1 text-muted-foreground">
                        {created ? <p>Created {created}</p> : null}
                        {updated ? <p>Updated {updated}</p> : null}
                      </div>
                    </DetailRow>
                  ) : null}
                </div>
              )}
            </ScrollArea>

            <div className="flex flex-wrap items-center gap-2 border-t px-6 py-4">
              {editing ? (
                <>
                  <Button
                    type="submit"
                    form="edit-calendar-event"
                    size="sm"
                    disabled={mutatePending}
                  >
                    {mutatePending ? "Saving…" : "Save changes"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={mutatePending}
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  {myInvite ? (
                    <>
                      <Button
                        size="sm"
                        disabled={rsvpPending || mutatePending || myInvite.response === "accepted"}
                        onClick={() => respond("accepted")}
                      >
                        <Check className="size-3.5" />
                        {myInvite.response === "accepted" ? "Approved" : "Approve"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={rsvpPending || mutatePending || myInvite.response === "tentative"}
                        onClick={() => respond("tentative")}
                      >
                        <HelpCircle className="size-3.5" />
                        Maybe
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={rsvpPending || mutatePending || myInvite.response === "declined"}
                        onClick={() => respond("declined")}
                      >
                        <X className="size-3.5" />
                        Decline
                      </Button>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={mutatePending}
                    onClick={() => setEditing(true)}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={mutatePending}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="studio-app">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this event?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Removes it from Google Calendar and notifies guests. This can’t be undone
                          here.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={removeEvent}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  {event.htmlLink ? (
                    <Button asChild variant="ghost" size="sm" className="sm:ml-auto">
                      <a href={event.htmlLink} target="_blank" rel="noreferrer">
                        Open in Google Calendar
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function eventEditDefaults(event: GoogleCalendarEvent) {
  const timeZone =
    event.startTimeZone ||
    Intl.DateTimeFormat().resolvedOptions().timeZone ||
    "UTC";
  const guests = event.attendees
    .map((person) => person.email)
    .filter((email): email is string => Boolean(email))
    .join(", ");

  if (event.allDay) {
    const startDate = event.start.slice(0, 10);
    const exclusiveEnd = (event.end || event.start).slice(0, 10);
    const inclusiveEnd = shiftDateStringLocal(exclusiveEnd, -1);
    return {
      title: event.title === "(No title)" ? "" : event.title,
      description: event.description ? stripHtml(event.description) : "",
      location: event.location ?? "",
      date: startDate,
      endDate: inclusiveEnd >= startDate ? inclusiveEnd : startDate,
      startTime: "09:00",
      endTime: "10:00",
      guests,
      timeZone,
    };
  }

  const start = new Date(event.start);
  const end = event.end ? new Date(event.end) : new Date(start.getTime() + 60 * 60 * 1000);
  return {
    title: event.title === "(No title)" ? "" : event.title,
    description: event.description ? stripHtml(event.description) : "",
    location: event.location ?? "",
    date: localDateValue(start),
    endDate: localDateValue(end),
    startTime: localTimeValue(start),
    endTime: localTimeValue(end),
    guests,
    timeZone,
  };
}

function localDateValue(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function localTimeValue(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function shiftDateStringLocal(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

function statusLabel(status: GoogleCalendarEvent["status"]) {
  switch (status) {
    case "confirmed":
      return "Confirmed";
    case "tentative":
      return "Tentative";
    case "cancelled":
      return "Cancelled";
    default:
      return "Event";
  }
}

function visibilityLabel(visibility: GoogleCalendarEvent["visibility"]) {
  switch (visibility) {
    case "public":
      return "Public";
    case "private":
      return "Private";
    case "confidential":
      return "Confidential";
    default:
      return "Default";
  }
}

function eventTypeLabel(type: string) {
  return type
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 text-muted-foreground">{icon}</div>
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <div className="text-foreground">{children}</div>
      </div>
    </div>
  );
}

function formatDayTitle(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}

function stripHtml(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function calendarErrorMessage(reason: string) {
  switch (reason) {
    case "not_configured":
      return "Google Calendar is not configured on the server.";
    case "service_role":
      return "SUPABASE_SERVICE_ROLE_KEY is required to store the connection.";
    case "denied":
      return "Google Calendar access was denied.";
    case "invalid_state":
      return "The Google sign-in expired. Try connecting again.";
    case "exchange_failed":
      return "Could not finish connecting to Google. Try again.";
    default:
      return "Could not connect Google Calendar.";
  }
}
