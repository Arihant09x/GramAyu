import apiClient from "./client";
import type { ApiResponse, LoginResponse, User } from "../types";

export const authAPI = {
  login: (email: string, password: string) =>
    apiClient.post<ApiResponse<LoginResponse>>("/auth/login", {
      email,
      password,
    }),

  register: (data: Partial<User> & { password: string }) =>
    apiClient.post<ApiResponse<User>>("/auth/register", data),

  logout: () => apiClient.post("/auth/logout"),

  getProfile: () => apiClient.get<ApiResponse<User>>("/auth/profile"),
};
