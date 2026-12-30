/** Estimated delivery window in Pakistan time, skipping Sundays. Returns null when not configured. */
const FMT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Karachi",
});

function pkt(d: Date): Date {
  // Work on the calendar day in Pakistan, independent of the device time zone.
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" })
    .format(d)
    .split("-")
    .map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2], 12));
}
function addWorkingDays(from: Date, days: number): Date {
  const d = pkt(from);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0) left -= 1;
  }
  return d;
}

export function deliveryWindow(
  now: Date,
  minDays: number,
  maxDays: number,
): string | null {
  if (!(minDays > 0) || !(maxDays >= minDays)) return null;
  const a = FMT.format(addWorkingDays(now, minDays));
  const b = FMT.format(addWorkingDays(now, maxDays));
  return a === b ? a : `${a} – ${b}`;
}
