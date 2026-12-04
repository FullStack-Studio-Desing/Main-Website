// Recurring invoice dates, shared by the invoice form preview and the server schedule.

export type RecurringFrequency = "weekly" | "monthly";

export type RecurringRule = {
  frequency: RecurringFrequency;
  /** Monthly: 1-31; shorter months use their last day. */
  day_of_month: number | null;
  /** Weekly: 0 = Sunday … 6 = Saturday. */
  day_of_week: number | null;
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Dates are plain YYYY-MM-DD, handled at UTC midnight so no timezone shifts creep in.
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toISO = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toISO(date);
}

/** `day` in that month, or the month's last day when it is shorter (31 → Feb 28). */
function dayInMonth(year: number, month: number, day: number) {
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last)));
}

/** First date on the rule that is on/after `from` (inclusive) or strictly after it. */
export function nextOccurrence(rule: RecurringRule, from: string, inclusive: boolean) {
  const start = toDate(from);
  if (rule.frequency === "weekly") {
    const target = rule.day_of_week ?? 1;
    let diff = (target - start.getUTCDay() + 7) % 7;
    if (diff === 0 && !inclusive) diff = 7;
    return addDays(from, diff);
  }
  const day = rule.day_of_month ?? 1;
  let candidate = dayInMonth(start.getUTCFullYear(), start.getUTCMonth(), day);
  if (candidate < start || (!inclusive && toISO(candidate) === from)) {
    candidate = dayInMonth(start.getUTCFullYear(), start.getUTCMonth() + 1, day);
  }
  return toISO(candidate);
}

function ordinal(day: number) {
  const suffix = day % 100 >= 11 && day % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][day % 10] ?? "th";
  return `${day}${suffix}`;
}

/** "Every month on the 1st", "Every week on Monday". */
export function describeRule(rule: RecurringRule) {
  if (rule.frequency === "weekly") return `Every week on ${WEEKDAYS[rule.day_of_week ?? 1]}`;
  const day = rule.day_of_month ?? 1;
  return day >= 31 ? "Every month on the last day" : `Every month on the ${ordinal(day)}`;
}

/** Period label on each generated invoice: "January 2027" or "Week of Jan 4, 2027". */
export function periodLabelFor(rule: RecurringRule, runOn: string) {
  const date = toDate(runOn);
  if (rule.frequency === "monthly") {
    return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  }
  return `Week of ${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date)}`;
}
