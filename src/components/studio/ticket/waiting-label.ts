/** Whole days / hours since `iso` (for awaiting-studio queue age). */
export function ticketWaitingLabel(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor(ms / 3_600_000);
  if (days >= 1) return `${days} day${days === 1 ? "" : "s"} waiting`;
  if (hours >= 1) return `${hours} hour${hours === 1 ? "" : "s"} waiting`;
  return "Just now";
}
