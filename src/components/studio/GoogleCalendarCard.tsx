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
  CALENDAR_TIME_ZONE,
  eventDayKey,
  eventRangeLabel,
  eventTimeLabel,
  formatCalendarDateTime,
  formatCalendarMonthKey,
  formatDayNumber,
  formatWeekdayHeading,
  parseCalendarMonth,
  parseCalendarView,
  parseCalendarWeekStart,
  shiftCalendarMonth,
  shiftCalendarWeek,
  simplifyRecurrence,
  sortUpcomingEvents,
  todayInCalendarTz,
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
import { EmptyState, Field, GroupHeader, ToneBadge, ToneIcon } from "@/components/studio/ui";
import { toneSolid, toneTextClass, type Tone } from "@/components/studio/portal/tones";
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
  const now = useNow();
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
      <CalendarSetupCard
        detail={
          state.status === "schema"
            ? "Run the Google Calendar SQL migration, then connect in Config."
            : "Add Google OAuth env vars on the server, then connect in Config."
        }
        cta="Open Config"
      />
    );
  }

  if (state.status === "error") {
    return (
      <CalendarSetupCard
        tone="rose"
        detail={state.message ?? "Something went wrong talking to Google. Reconnect in Config."}
        cta="Reconnect in Config"
      />
    );
  }

  if (state.status === "not_connected") {
    return (
      <CalendarSetupCard
        detail="Connect Google Calendar once in Config, then schedule Meet calls and invite guests from this dashboard."
        cta="Connect in Config"
      />
    );
  }

  const prevMonth = shiftCalendarMonth(year, month, -1);
  const nextMonth = shiftCalendarMonth(year, month, 1);
  const prevMonthKey = formatCalendarMonthKey(prevMonth.year, prevMonth.month);
  const nextMonthKey = formatCalendarMonthKey(nextMonth.year, nextMonth.month);
  const prevWeekKey = shiftCalendarWeek(resolvedWeekKey, -1);
  const nextWeekKey = shiftCalendarWeek(resolvedWeekKey, 1);
  const today = todayInCalendarTz();
  const showingToday =
    view === "week"
      ? resolvedWeekKey === parseCalendarWeekStart(today)
      : view === "month"
        ? resolvedMonthKey === today.slice(0, 7)
        : true;

  const navLabel =
    view === "week"
      ? calendarWeekLabel(resolvedWeekKey)
      : view === "list"
        ? "Next 45 days"
        : calendarMonthLabel(year, month);

  const nextUp = now ? nextUpcoming(state.events, now) : null;

  return (
    <section
      id="calendar"
      className="scroll-mt-8 overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none"
    >
      <div className="space-y-4 px-5 pt-5">
        <div className="flex items-center gap-3">
          <ToneIcon icon={<CalendarDays />} tone="sky" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold tracking-tight">Calendar</h2>
            <p className="truncate text-xs text-muted-foreground">{state.googleEmail}</p>
          </div>
          <FormDialog
            key={meetingKey}
            trigger="New meeting"
            title="New meeting"
            description="Creates a Google Calendar event with an optional Meet link and guest invites."
            size="sm"
            triggerClassName="h-9 rounded-full px-4"
          >
            <CreateMeetingForm onSuccess={() => setMeetingKey((key) => key + 1)} />
          </FormDialog>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <ViewSwitcher view={view} monthKey={resolvedMonthKey} weekKey={resolvedWeekKey} />
          {view !== "list" ? (
            <div className="flex items-center gap-1.5">
              {showingToday ? null : (
                <Link
                  scroll={false}
                  href={calendarHref({ view })}
                  className="mr-1 flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  Today
                </Link>
              )}
              <NavArrow
                href={calendarHref({
                  view,
                  monthKey: view === "month" ? prevMonthKey : resolvedMonthKey,
                  weekKey: view === "week" ? prevWeekKey : resolvedWeekKey,
                })}
                label={view === "week" ? "Previous week" : "Previous month"}
                icon={<ChevronLeft />}
              />
              <p className="min-w-[8.5rem] text-center text-sm font-semibold tabular-nums">{navLabel}</p>
              <NavArrow
                href={calendarHref({
                  view,
                  monthKey: view === "month" ? nextMonthKey : resolvedMonthKey,
                  weekKey: view === "week" ? nextWeekKey : resolvedWeekKey,
                })}
                label={view === "week" ? "Next week" : "Next month"}
                icon={<ChevronRight />}
              />
            </div>
          ) : (
            <p className="text-sm font-semibold text-muted-foreground">{navLabel}</p>
          )}
        </div>

        {nextUp && now ? <NextUpStrip event={nextUp} now={now} onOpen={() => setSelected(nextUp)} /> : null}
      </div>

      <div className="p-5">
        {view === "month" ? (
          <MonthView cells={monthCells} now={now} onSelect={setSelected} onShowDay={setDayEvents} />
        ) : null}
        {view === "week" ? <WeekView cells={weekCells} now={now} onSelect={setSelected} /> : null}
        {view === "list" ? <UpcomingListView events={listEvents} now={now} onSelect={setSelected} /> : null}
      </div>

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
            <DialogTitle>{dayEvents ? formatDayTitle(dayEvents.date) : "Events"}</DialogTitle>
            <DialogDescription>
              {dayEvents ? `${dayEvents.events.length} event${dayEvents.events.length === 1 ? "" : "s"}` : ""}
            </DialogDescription>
          </DialogHeader>
          <Agenda
            events={dayEvents?.events ?? []}
            now={now}
            onSelect={(event) => {
              setDayEvents(null);
              setSelected(event);
            }}
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ---------------------------------------------------------------- Pieces

/** Setup / error states: one quiet card pointing at Config. */
function CalendarSetupCard({ detail, cta, tone = "sky" }: { detail: string; cta: string; tone?: Tone }) {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-[20px] border bg-card p-5 text-card-foreground shadow-sm dark:shadow-none">
      <ToneIcon icon={<CalendarDays />} tone={tone} size="lg" />
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-[17px] font-semibold tracking-tight">Calendar</h2>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
      <Button asChild size="sm" variant="outline" className="h-9 rounded-full px-4">
        <Link href="/admin/config">
          <Settings className="size-3.5" />
          {cta}
        </Link>
      </Button>
    </section>
  );
}

function NavArrow({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <Link
      scroll={false}
      href={href}
      aria-label={label}
      className="flex size-8 items-center justify-center rounded-full border transition-colors hover:bg-muted [&>svg]:size-4"
    >
      {icon}
    </Link>
  );
}

/** Segmented control from the client app. */
function ViewSwitcher({ view, monthKey, weekKey }: { view: CalendarView; monthKey: string; weekKey: string }) {
  const options: { id: CalendarView; label: string; icon: ReactNode }[] = [
    { id: "week", label: "Week", icon: <Columns3 /> },
    { id: "month", label: "Month", icon: <LayoutGrid /> },
    { id: "list", label: "Agenda", icon: <List /> },
  ];
  return (
    <div className="flex rounded-full bg-muted p-1">
      {options.map((option) => {
        const active = view === option.id;
        return (
          <Link
            key={option.id}
            scroll={false}
            href={calendarHref({ view: option.id, monthKey, weekKey })}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors [&>svg]:size-3.5",
              active
                ? "bg-background font-semibold text-foreground shadow-sm dark:bg-secondary"
                : "font-medium text-muted-foreground hover:text-foreground",
            )}
          >
            {option.icon}
            {option.label}
          </Link>
        );
      })}
    </div>
  );
}

/** Dark strip with the next event, a countdown, and a Join button for calls. */
function NextUpStrip({ event, now, onOpen }: { event: GoogleCalendarEvent; now: number; onOpen: () => void }) {
  const link = joinLink(event);
  const startsIn = Date.parse(event.start) - now;
  const live = startsIn <= 0;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-neutral-900 p-3 pl-4 text-neutral-50 dark:border dark:bg-neutral-800/70">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-50/60">
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", live ? "animate-pulse bg-[#fb7185]" : "bg-[#68ef3f]")}
          />
          {live ? "Happening now" : `Next up · ${countdown(startsIn)}`}
        </span>
        <span className="mt-0.5 block truncate text-[15px] font-semibold">{event.title}</span>
        <span className="block truncate text-xs text-neutral-50/60">
          {dayLabel(eventDayKey(event))} · {timeRange(event)}
          {event.attendees.length ? ` · ${event.attendees.length} guest${event.attendees.length === 1 ? "" : "s"}` : ""}
        </span>
      </button>
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-neutral-50 px-4 text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90"
        >
          <Video className="size-4" />
          Join
        </a>
      ) : null}
    </div>
  );
}

/** Week: day strip + agenda below xl; seven columns on wide screens. */
function WeekView({
  cells,
  now,
  onSelect,
}: {
  cells: CalendarDayCell[];
  now: number | null;
  onSelect: (event: GoogleCalendarEvent) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const day = cells.find((cell) => cell.date === picked) ?? cells.find((cell) => cell.isToday) ?? cells[0];

  return (
    <>
      <div className="space-y-4 xl:hidden">
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => (
            <DayPill
              key={cell.date}
              cell={cell}
              selected={cell.date === day?.date}
              onClick={() => setPicked(cell.date)}
            />
          ))}
        </div>
        {day ? (
          <div className="space-y-2.5">
            <GroupHeader label={dayLabel(day.date)} detail={eventCount(day.events.length)} />
            <Agenda events={day.events} now={now} onSelect={onSelect} empty="Nothing scheduled. Enjoy the open day." />
          </div>
        ) : null}
      </div>

      <div className="hidden grid-cols-7 gap-2 xl:grid">
        {cells.map((cell) => (
          <div
            key={cell.date}
            className={cn("min-h-[20rem] rounded-2xl p-2", cell.isToday ? "bg-muted/70" : "bg-muted/30")}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-medium text-muted-foreground">{formatWeekdayHeading(cell.date)}</span>
              <DayNumber cell={cell} />
            </div>
            {cell.events.length === 0 ? (
              <p className="px-1 pt-2 text-xs text-muted-foreground/70">Free</p>
            ) : (
              <ul className="space-y-1.5">
                {byStart(cell.events).map((event) => (
                  <li key={event.id}>
                    <EventChip event={event} now={now} onClick={() => onSelect(event)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/** Month: dot calendar + agenda below lg; full grid with chips on wide screens. */
function MonthView({
  cells,
  now,
  onSelect,
  onShowDay,
}: {
  cells: CalendarDayCell[];
  now: number | null;
  onSelect: (event: GoogleCalendarEvent) => void;
  onShowDay: (value: { date: string; events: GoogleCalendarEvent[] }) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const day =
    cells.find((cell) => cell.date === picked) ??
    cells.find((cell) => cell.isToday && cell.inMonth) ??
    cells.find((cell) => cell.inMonth);
  // Drop a trailing week that belongs entirely to the next month.
  const rows = cells.slice(35).some((cell) => cell.inMonth) ? cells : cells.slice(0, 35);

  return (
    <>
      <div className="space-y-4 lg:hidden">
        <div>
          <WeekdayRow />
          <div className="grid grid-cols-7 gap-y-1">
            {rows.map((cell) => {
              const selected = cell.date === day?.date;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setPicked(cell.date)}
                  aria-pressed={selected}
                  className="flex flex-col items-center gap-1 py-1"
                >
                  <span
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full text-sm tabular-nums transition-colors",
                      selected
                        ? "bg-primary font-semibold text-primary-foreground"
                        : cell.isToday
                          ? "font-bold text-sky-600 dark:text-sky-400"
                          : cell.inMonth
                            ? "text-foreground hover:bg-muted"
                            : "text-muted-foreground/50",
                    )}
                  >
                    {formatDayNumber(cell.date)}
                  </span>
                  <EventDots events={cell.events} />
                </button>
              );
            })}
          </div>
        </div>
        {day ? (
          <div className="space-y-2.5">
            <GroupHeader label={dayLabel(day.date)} detail={eventCount(day.events.length)} />
            <Agenda events={day.events} now={now} onSelect={onSelect} empty="Nothing scheduled." />
          </div>
        ) : null}
      </div>

      <div className="hidden lg:block">
        <WeekdayRow />
        <div className="grid grid-cols-7 gap-1.5">
          {rows.map((cell) => (
            <div
              key={cell.date}
              className={cn(
                "min-h-[7.5rem] rounded-xl p-1.5",
                cell.isToday ? "bg-muted/80 ring-1 ring-inset ring-foreground/10" : cell.inMonth ? "bg-muted/35" : "bg-transparent",
              )}
            >
              <div className="mb-1 flex justify-end">
                <DayNumber cell={cell} />
              </div>
              <ul className="space-y-1">
                {byStart(cell.events).slice(0, 3).map((event) => (
                  <li key={event.id}>
                    <EventChip event={event} now={now} compact onClick={() => onSelect(event)} />
                  </li>
                ))}
                {cell.events.length > 3 ? (
                  <li>
                    <button
                      type="button"
                      className="w-full px-1.5 text-left text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                      onClick={() => onShowDay({ date: cell.date, events: cell.events })}
                    >
                      +{cell.events.length - 3} more
                    </button>
                  </li>
                ) : null}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function UpcomingListView({
  events,
  now,
  onSelect,
}: {
  events: GoogleCalendarEvent[];
  now: number | null;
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
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.day} className="space-y-2.5">
          <GroupHeader label={dayLabel(group.day)} detail={eventCount(group.events.length)} />
          <Agenda events={group.events} now={now} onSelect={onSelect} />
        </div>
      ))}
    </div>
  );
}

/** Day's events as cards: time column, colored bar, title and details, Join for calls. */
function Agenda({
  events,
  now,
  onSelect,
  empty = "No events.",
}: {
  events: GoogleCalendarEvent[];
  now: number | null;
  onSelect: (event: GoogleCalendarEvent) => void;
  empty?: string;
}) {
  if (events.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{empty}</p>
    );
  }
  return (
    <ul className="space-y-2">
      {byStart(events).map((event) => {
        const tone = eventTone(event);
        const link = joinLink(event);
        const past = isPast(event, now);
        const live = !past && now !== null && !event.allDay && Date.parse(event.start) <= now;
        return (
          <li
            key={event.id}
            className={cn(
              "flex items-center gap-2 rounded-2xl border bg-card pr-3 transition-colors hover:bg-muted/60",
              past && "opacity-55",
            )}
          >
            <button type="button" onClick={() => onSelect(event)} className="flex min-w-0 flex-1 items-stretch gap-3 py-3 pl-3 text-left">
              <span className="w-[4.25rem] shrink-0 text-right">
                <span className="block text-sm font-semibold tabular-nums">
                  {event.allDay ? "All day" : eventTimeLabel(event)}
                </span>
                {event.allDay ? null : (
                  <span className="block text-xs tabular-nums text-muted-foreground">{durationLabel(event)}</span>
                )}
              </span>
              <span aria-hidden className={cn("w-1 shrink-0 rounded-full", toneSolid[tone])} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">{event.title}</span>
                  {live ? <ToneBadge tone="rose" label="Now" /> : null}
                </span>
                <span className="mt-0.5 flex items-center gap-3 truncate text-xs text-muted-foreground">
                  {link ? (
                    <span className="flex items-center gap-1">
                      <Video className="size-3" />
                      Meet
                    </span>
                  ) : null}
                  {event.location ? (
                    <span className="flex min-w-0 items-center gap-1">
                      <MapPin className="size-3 shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </span>
                  ) : null}
                  {event.attendees.length ? (
                    <span className="flex items-center gap-1">
                      <Users className="size-3" />
                      {event.attendees.length}
                    </span>
                  ) : null}
                  {!link && !event.location && !event.attendees.length ? (event.busy ? "Busy" : "Free") : null}
                </span>
              </span>
            </button>
            {link && !past ? (
              <a
                href={link}
                target="_blank"
                rel="noreferrer"
                className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Join
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Small event card for grid cells: colored bar, time, title. */
function EventChip({
  event,
  now,
  compact = false,
  onClick,
}: {
  event: GoogleCalendarEvent;
  now: number | null;
  compact?: boolean;
  onClick: () => void;
}) {
  const tone = eventTone(event);
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${eventTimeLabel(event)} · ${event.title}`}
      className={cn(
        "flex w-full gap-1.5 rounded-lg bg-card text-left shadow-sm transition-colors hover:bg-background dark:shadow-none",
        compact ? "px-1.5 py-1" : "p-2",
        isPast(event, now) && "opacity-55",
      )}
    >
      <span aria-hidden className={cn("w-[3px] shrink-0 rounded-full", toneSolid[tone])} />
      <span className="min-w-0 flex-1">
        <span className={cn("block font-semibold tabular-nums", compact ? "text-[10px]" : "text-[11px]", toneTextClass[tone])}>
          {event.allDay ? "All day" : eventTimeLabel(event)}
        </span>
        <span className={cn("block font-medium leading-snug", compact ? "truncate text-[11px]" : "line-clamp-2 text-xs")}>
          {event.title}
        </span>
      </span>
    </button>
  );
}

function DayPill({ cell, selected, onClick }: { cell: CalendarDayCell; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex flex-col items-center gap-1 rounded-2xl py-2 transition-colors",
        selected ? "bg-primary text-primary-foreground" : "hover:bg-muted",
      )}
    >
      <span className={cn("text-[11px] font-medium", selected ? "text-primary-foreground/70" : "text-muted-foreground")}>
        {formatWeekdayHeading(cell.date)}
      </span>
      <span
        className={cn(
          "text-base font-semibold tabular-nums",
          !selected && cell.isToday && "text-sky-600 dark:text-sky-400",
        )}
      >
        {formatDayNumber(cell.date)}
      </span>
      <EventDots events={cell.events} inverted={selected} />
    </button>
  );
}

function DayNumber({ cell }: { cell: CalendarDayCell }) {
  return (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
        cell.isToday ? "bg-primary text-primary-foreground" : cell.inMonth ? "text-foreground" : "text-muted-foreground/50",
      )}
    >
      {formatDayNumber(cell.date)}
    </span>
  );
}

function WeekdayRow() {
  return (
    <div className="mb-1.5 grid grid-cols-7">
      {calendarWeekdayLabels().map((label) => (
        <div key={label} className="text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
      ))}
    </div>
  );
}

/** Up to three colored dots, one per event. */
function EventDots({ events, inverted = false }: { events: GoogleCalendarEvent[]; inverted?: boolean }) {
  return (
    <span aria-hidden className="flex h-1.5 items-center gap-0.5">
      {events.slice(0, 3).map((event) => (
        <span
          key={event.id}
          className={cn("size-1.5 rounded-full", inverted ? "bg-primary-foreground/80" : toneSolid[eventTone(event)])}
        />
      ))}
    </span>
  );
}

// ---------------------------------------------------------------- Event helpers

/** Calls = emerald, all-day = violet, declined = slate, everything else = sky. */
function eventTone(event: GoogleCalendarEvent): Tone {
  const me = event.attendees.find((person) => person.self);
  if (me?.response === "declined" || event.status === "cancelled") return "slate";
  if (event.allDay) return "violet";
  if (joinLink(event)) return "emerald";
  return "sky";
}

/** All-day events first, then by start time. */
function byStart(events: GoogleCalendarEvent[]) {
  return [...events].sort((a, b) => Number(b.allDay) - Number(a.allDay) || Date.parse(a.start) - Date.parse(b.start));
}

function joinLink(event: GoogleCalendarEvent) {
  return event.conference.find((entry) => entry.type === "video")?.uri ?? event.hangoutLink ?? null;
}

function eventEnd(event: GoogleCalendarEvent) {
  return event.end ? Date.parse(event.end) : Date.parse(event.start) + 60 * 60 * 1000;
}

function isPast(event: GoogleCalendarEvent, now: number | null) {
  if (now === null) return false;
  if (event.allDay) return (event.end ?? event.start).slice(0, 10) <= todayInCalendarTz();
  return eventEnd(event) < now;
}

/** The next (or current) timed event that hasn't ended, skipping declined ones. */
function nextUpcoming(events: GoogleCalendarEvent[], now: number) {
  const horizon = now + 7 * 86_400_000;
  return (
    sortUpcomingEvents(events).find(
      (event) =>
        !event.allDay &&
        eventTone(event) !== "slate" &&
        eventEnd(event) > now &&
        Date.parse(event.start) < horizon,
    ) ?? null
  );
}

function countdown(ms: number) {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `in ${Math.max(1, minutes)} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} hr`;
  const days = Math.round(hours / 24);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

function durationLabel(event: GoogleCalendarEvent) {
  const minutes = Math.round((eventEnd(event) - Date.parse(event.start)) / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} hr`;
}

function timeRange(event: GoogleCalendarEvent) {
  if (event.allDay) return "All day";
  const format = (ms: number) =>
    new Intl.DateTimeFormat("en-US", { timeZone: CALENDAR_TIME_ZONE, hour: "numeric", minute: "2-digit" }).format(ms);
  return `${format(Date.parse(event.start))} – ${format(eventEnd(event))}`;
}

/** "Today", "Tomorrow", or "Thursday, Dec 4". */
function dayLabel(date: string) {
  const today = todayInCalendarTz();
  if (date === today) return "Today";
  if (date === shiftDateStringLocal(today, 1)) return "Tomorrow";
  if (date === shiftDateStringLocal(today, -1)) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}

function eventCount(count: number) {
  return count ? `${count} event${count === 1 ? "" : "s"}` : "";
}

/** Current time, set after mount (so server and client markup match) and every minute after. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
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
                  <ToneBadge tone={rsvpTone(myInvite.response)} label={`Your RSVP: ${attendeeResponseLabel(myInvite.response)}`} />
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
              {!editing && video?.uri ? (
                <a
                  href={video.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:w-fit sm:px-6"
                >
                  <Video className="size-4" />
                  Join {video.label || "video call"}
                </a>
              ) : null}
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
                      <ul className="divide-y divide-border overflow-hidden rounded-xl border">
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
                            <ToneBadge tone={rsvpTone(person.response)} label={attendeeResponseLabel(person.response)} />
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

function rsvpTone(response: GoogleCalendarEvent["attendees"][number]["response"]): Tone {
  if (response === "accepted") return "emerald";
  if (response === "declined") return "rose";
  if (response === "tentative") return "amber";
  return "slate";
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
