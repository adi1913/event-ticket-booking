import type { Booking, EventFilters, EventItem, EventPayload, EventUpdatePayload, Page } from "../types";
import { apiClient } from "./apiClient";

/** Drops empty values so the API only receives filters the user actually set. */
function cleanParams(filters: EventFilters): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === "") continue;
    out[key] = value as string | number | boolean;
  }
  return out;
}

export const eventService = {
  async search(filters: EventFilters = {}): Promise<Page<EventItem>> {
    return (await apiClient.get<Page<EventItem>>("/api/events/search", { params: cleanParams(filters) })).data;
  },
  async get(id: number): Promise<EventItem> {
    return (await apiClient.get<EventItem>(`/api/events/${id}`)).data;
  },
  async create(payload: EventPayload): Promise<EventItem> {
    return (await apiClient.post<EventItem>("/api/events", payload)).data;
  },
  async update(id: number, payload: EventUpdatePayload): Promise<EventItem> {
    return (await apiClient.put<EventItem>(`/api/events/${id}`, payload)).data;
  },
  async remove(id: number): Promise<void> {
    await apiClient.delete(`/api/events/${id}`);
  },
  async addSeats(id: number, seats: number): Promise<EventItem> {
    return (await apiClient.post<EventItem>(`/api/events/${id}/add-seats`, { seats })).data;
  },
  async book(id: number, tickets: number): Promise<Booking> {
    return (await apiClient.post<Booking>(`/api/events/${id}/book`, { tickets })).data;
  },
};
