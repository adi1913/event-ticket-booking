import type { Booking, EventItem } from "../src/types";

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    event_code: "EV-1",
    name: "Jazz Night",
    description: "An evening of jazz.",
    venue: "Blue Note Club",
    category: "concert",
    event_date: inDays(7),
    ticket_price: "500.00",
    total_seats: 10,
    available_seats: 3,
    image_url: null,
    created_at: inDays(-1),
    is_sold_out: false,
    has_started: false,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 11,
    booking_reference: "BK-ABC12345",
    tickets: 2,
    ticket_price_at_booking: "500.00",
    total_price: "1000.00",
    booking_status: "confirmed",
    booked_at: inDays(-1),
    cancelled_at: null,
    can_cancel: true,
    event: {
      id: 1,
      event_code: "EV-1",
      name: "Jazz Night",
      venue: "Blue Note Club",
      category: "concert",
      event_date: inDays(7),
      image_url: null,
    },
    ...overrides,
  };
}
