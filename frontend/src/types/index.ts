/** Mirrors the FastAPI response schemas. Decimal values arrive as strings in JSON. */

export type Role = "user" | "admin";

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string;
  total_seats: number;
  available_seats: number;
  image_url: string | null;
  created_at: string;
  is_sold_out: boolean;
  has_started: boolean;
}

export interface EventSummary {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  image_url: string | null;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: number;
  booking_reference: string;
  tickets: number;
  ticket_price_at_booking: string;
  total_price: string;
  booking_status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event: EventSummary;
  can_cancel: boolean;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminStats {
  total_events: number;
  upcoming_events: number;
  total_bookings: number;
  tickets_sold: number;
  available_seats: number;
  revenue: string;
}

export type EventSort = "upcoming" | "price_asc" | "price_desc";

export interface EventFilters {
  q?: string;
  venue?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  min_price?: string;
  max_price?: string;
  include_past?: boolean;
  sort?: EventSort;
  page?: number;
  page_size?: number;
}

export interface EventPayload {
  event_code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string;
  total_seats: number;
  image_url: string | null;
}

/** total_seats cannot be edited; use the add-seats action instead. */
export type EventUpdatePayload = Partial<Omit<EventPayload, "total_seats">>;
