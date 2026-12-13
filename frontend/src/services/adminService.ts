import type { AdminStats } from "../types";
import { apiClient } from "./apiClient";

export const adminService = {
  async stats(): Promise<AdminStats> {
    return (await apiClient.get<AdminStats>("/api/admin/stats")).data;
  },
};
