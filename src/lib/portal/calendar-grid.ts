import type { GoogleCalendarEvent } from "@/lib/portal/google-calendar-types";

export const CALENDAR_TIME_ZONE = "America/New_York";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export type CalendarDayCell = {
  date: string; // YYYY-MM-DD in calendar timezone
  inMonth: boolean;
  isToday: boolean;
  events: GoogleCalendarEvent[];
};

/** Parse `YYYY-MM` or fall back to the current month in the calendar timezone. */
export function parseCalendarMonth(raw?: string | null): { year: number; month: number } {
  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const year = Number(raw.slice(0, 4));
    const month = Number(raw.slice(5, 7));
    if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) {
      return { year, month };
    }
  }
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CALENDAR_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { year, month };
}

export function formatCalendarMonthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function shiftCalendarMonth(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export function calendarMonthLabel(year: number, month: number) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function calendarWeekdayLabels() {
  return [...WEEKDAYS];
}

/** Inclusive ISO range covering the Sunday–Saturday grid for a month. */
export function calendarGridRange(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startOffset = first.getUTCDay(); // Sunday = 0
  const gridStart = new Date(Date.UTC(year, month - 1, 1 - startOffset));
  const gridEnd = new Date(gridStart);
  gridEnd.setUTCDate(gridEnd.getUTCDate() + 41); // 6 weeks
  return {
    timeMin: `${formatUtcDate(gridStart)}T00:00:00.000Z`,
    timeMax: `${formatUtcDate(new Date(gridEnd.getTime() + 86_400_000))}T00:00:00.000Z`,
    gridStart: formatUtcDate(gridStart),
    gridEnd: formatUtcDate(gridEnd),
  };
}

function formatUtcDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function eventDayKey(event: GoogleCalendarEvent): string {
  if (event.allDay) return event.start.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CALENDAR_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(event.start));
}

export function eventTimeLabel(event: GoogleCalendarEvent) {
  if (event.allDay) return "All day";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(event.start));
}

export function eventRangeLabel(event: GoogleCalendarEvent) {
  if (event.allDay) {
    const startDay = event.start.slice(0, 10);
    const endExclusive = event.end?.slice(0, 10);
    const endDay =
      endExclusive && endExclusive > startDay
        ? formatUtcDate(new Date(Date.parse(`${endExclusive}T12:00:00Z`) - 86_400_000))
        : startDay;
    const startLabel = formatDayHeading(startDay);
    if (endDay === startDay) return `All day · ${startLabel}`;
    return `All day · ${startLabel} – ${formatDayHeading(endDay)}`;
  }

  const start = new Date(event.start);
  const end = event.end ? new Date(event.end) : null;
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(start);
  const startTime = new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(start);
  if (!end) return `${day} · ${startTime}`;
  const endTime = new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(end);
  return `${day} · ${startTime} – ${endTime}`;
}

function formatDayHeading(day: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${day}T12:00:00Z`));
}

export function formatCalendarDateTime(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function attendeeResponseLabel(
  response: "accepted" | "declined" | "tentative" | "needsAction" | "unknown",
) {
  switch (response) {
    case "accepted":
      return "Yes";
    case "declined":
      return "No";
    case "tentative":
      return "Maybe";
    case "needsAction":
      return "Awaiting";
    default:
      return "Unknown";
  }
}

export function simplifyRecurrence(rules: string[]) {
  return rules
    .map((rule) => {
      const match = /FREQ=([A-Z]+)/i.exec(rule);
      const freq = match?.[1]?.toLowerCase();
      if (!freq) return rule.replace(/^RRULE:/i, "");
      if (freq === "daily") return "Repeats daily";
      if (freq === "weekly") return "Repeats weekly";
      if (freq === "monthly") return "Repeats monthly";
      if (freq === "yearly") return "Repeats yearly";
      return `Repeats ${freq}`;
    })
    .filter(Boolean);
}

export type CalendarView = "month" | "week" | "list";

export function parseCalendarView(raw?: string | null): CalendarView {
  if (raw === "week" || raw === "list" || raw === "month") return raw;
  return "month";
}

export function todayInCalendarTz() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CALENDAR_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Normalize to the Sunday that starts the week containing `raw` (YYYY-MM-DD). */
export function parseCalendarWeekStart(raw?: string | null): string {
  const fallback = todayInCalendarTz();
  const day = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : fallback;
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return sundayOnOrBefore(fallback);
  }
  return sundayOnOrBefore(formatUtcDate(date));
}

function sundayOnOrBefore(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - date.getUTCDay());
  return formatUtcDate(date);
}

export function shiftCalendarWeek(weekStart: string, deltaWeeks: number) {
  const date = new Date(`${weekStart}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + deltaWeeks * 7);
  return formatUtcDate(date);
}

export function calendarWeekLabel(weekStart: string) {
  const start = new Date(`${weekStart}T12:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const sameMonth = start.getUTCMonth() === end.getUTCMonth();
  const startLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(start);
  const endLabel = new Intl.DateTimeFormat("en-US", {
    ...(sameMonth ? {} : { month: "short" as const }),
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(end);
  return `${startLabel} – ${endLabel}`;
}

export function calendarWeekRange(weekStart: string) {
  const start = new Date(`${weekStart}T12:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return {
    timeMin: `${formatUtcDate(start)}T00:00:00.000Z`,
    timeMax: `${formatUtcDate(new Date(end.getTime() + 86_400_000))}T00:00:00.000Z`,
    gridStart: formatUtcDate(start),
    gridEnd: formatUtcDate(end),
  };
}

export function calendarListRange(days = 45) {
  const start = new Date();
  const end = new Date(Date.now() + days * 86_400_000);
  return {
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
  };
}

export function groupEventsByDay(events: GoogleCalendarEvent[]) {
  const byDay = new Map<string, GoogleCalendarEvent[]>();
  for (const event of events) {
    const key = eventDayKey(event);
    const list = byDay.get(key) ?? [];
    list.push(event);
    byDay.set(key, list);
  }
  return byDay;
}

export function buildCalendarGrid(
  year: number,
  month: number,
  events: GoogleCalendarEvent[],
): CalendarDayCell[] {
  const { gridStart } = calendarGridRange(year, month);
  const today = todayInCalendarTz();
  const byDay = groupEventsByDay(events);

  const start = new Date(`${gridStart}T12:00:00Z`);
  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + i);
    const key = formatUtcDate(date);
    const inMonth = date.getUTCMonth() + 1 === month && date.getUTCFullYear() === year;
    cells.push({
      date: key,
      inMonth,
      isToday: key === today,
      events: byDay.get(key) ?? [],
    });
  }
  return cells;
}

export function buildCalendarWeek(
  weekStart: string,
  events: GoogleCalendarEvent[],
): CalendarDayCell[] {
  const today = todayInCalendarTz();
  const byDay = groupEventsByDay(events);
  const start = new Date(`${weekStart}T12:00:00Z`);
  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + i);
    const key = formatUtcDate(date);
    cells.push({
      date: key,
      inMonth: true,
      isToday: key === today,
      events: byDay.get(key) ?? [],
    });
  }
  return cells;
}

export function sortUpcomingEvents(events: GoogleCalendarEvent[]) {
  return [...events].sort((a, b) => a.start.localeCompare(b.start));
}

export function calendarHref(opts: {
  view: CalendarView;
  monthKey?: string;
  weekKey?: string;
}) {
  const params = new URLSearchParams();
  if (opts.view !== "month") params.set("calView", opts.view);
  if (opts.view === "month" && opts.monthKey) params.set("cal", opts.monthKey);
  if (opts.view === "week" && opts.weekKey) params.set("calWeek", opts.weekKey);
  if (opts.view === "list" && opts.monthKey) params.set("cal", opts.monthKey);
  const qs = params.toString();
  return qs ? `/admin?${qs}` : "/admin";
}

export function formatDayHeadingPublic(day: string) {
  return formatDayHeading(day);
}

export function formatWeekdayHeading(day: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
  }).format(new Date(`${day}T12:00:00Z`));
}

export function formatDayNumber(day: string) {
  return Number(day.slice(8, 10));
}
