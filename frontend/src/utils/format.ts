/** Display formatting. Dates render in the viewer's local timezone. */

export function toNumber(value: string | number): number {
  return typeof value === "number" ? value : Number(value);
}

export function formatPrice(value: string | number): string {
  const n = toNumber(value);
  if (n === 0) return "Free";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Value for an <input type="datetime-local"> (local time, no timezone suffix). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Converts a datetime-local value to a UTC ISO string for the API. */
export function fromDateTimeLocal(value: string): string {
  return new Date(value).toISOString();
}

/** Start / end of a yyyy-mm-dd day (local time) as UTC ISO strings, for date-range filters. */
export function startOfDayISO(day: string): string {
  return new Date(`${day}T00:00:00`).toISOString();
}

export function endOfDayISO(day: string): string {
  return new Date(`${day}T23:59:59.999`).toISOString();
}
