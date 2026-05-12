import apiClient from "./client";
import type { ApiResponse, User, Patient } from "../types";

export const adminAPI = {
  // Get all users
  getAllUsers: () => apiClient.get<ApiResponse<User[]>>("/admin/users"),

  // Get all patients
  getAllPatients: () =>
    apiClient.get<ApiResponse<Patient[]>>("/admin/patients"),

  // Get system stats
  getStats: () => apiClient.get<ApiResponse<any>>("/admin/stats"),

  // Assign doctor to patient
  assignDoctor: (patientId: string, doctorId: string) =>
    apiClient.put<ApiResponse<Patient>>(`/admin/assign-doctor/${patientId}`, {
      doctorId,
    }),

  // Create user
  createUser: (data: Partial<User> & { password: string }) =>
    apiClient.post<ApiResponse<User>>("/admin/users", data),

  // Update user
  updateUser: (id: string, data: Partial<User>) =>
    apiClient.put<ApiResponse<User>>(`/admin/users/${id}`, data),

  // Delete user
  deleteUser: (id: string) =>
    apiClient.delete<ApiResponse<void>>(`/admin/users/${id}`),
};
