import type { AuthResponse, User } from "../types";
import { apiClient } from "./apiClient";

export const authService = {
  async register(payload: { full_name: string; email: string; password: string }): Promise<AuthResponse> {
    return (await apiClient.post<AuthResponse>("/api/auth/register", payload)).data;
  },
  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return (await apiClient.post<AuthResponse>("/api/auth/login", payload)).data;
  },
  async me(): Promise<User> {
    return (await apiClient.get<User>("/api/auth/me")).data;
  },
};
