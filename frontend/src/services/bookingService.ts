import type { Booking } from "../types";
import { apiClient } from "./apiClient";

export const bookingService = {
  async mine(): Promise<Booking[]> {
    return (await apiClient.get<Booking[]>("/api/bookings/me")).data;
  },
  async cancel(id: number): Promise<Booking> {
    return (await apiClient.post<Booking>(`/api/bookings/${id}/cancel`)).data;
  },
};
