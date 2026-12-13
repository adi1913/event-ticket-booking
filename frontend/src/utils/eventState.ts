import type { EventItem } from "../types";

export type AvailabilityState = "available" | "low" | "sold_out" | "started";

const LOW_THRESHOLD = 20;

export function availabilityOf(event: Pick<EventItem, "available_seats" | "has_started" | "is_sold_out">): AvailabilityState {
  if (event.has_started) return "started";
  if (event.is_sold_out) return "sold_out";
  if (event.available_seats <= LOW_THRESHOLD) return "low";
  return "available";
}

export function availabilityLabel(event: Pick<EventItem, "available_seats" | "has_started" | "is_sold_out">): string {
  switch (availabilityOf(event)) {
    case "started":
      return "Event started";
    case "sold_out":
      return "Sold out";
    case "low":
      return `Only ${event.available_seats} left`;
    default:
      return `${event.available_seats} seats available`;
  }
}
