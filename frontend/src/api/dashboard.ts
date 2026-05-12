import apiClient from "./client";
import type { ApiResponse } from "../types";

export interface DashboardStats {
  overview: Record<string, any>;
  trends?: Record<string, any>;
  distributions?: Record<string, any>;
  treatmentStatus?: Record<string, any>;
  topSymptoms?: Array<{ symptom: string; count: number }>;
  topDiseases?: Array<{ disease: string; count: number }>;
  avgVitals?: Record<string, number>;
  performance?: Record<string, any>;
  recentPatients?: Array<any>;
  systemHealth?: Record<string, any>;
  userBreakdown?: Record<string, any>;
  patientStats?: Record<string, any>;
  data?: Record<string, any>;
}

export const dashboardAPI = {
  // Operator Dashboard Stats
  getOperatorStats: () =>
    apiClient.get<ApiResponse<{ data: DashboardStats }>>("/dashboard/operator/stats"),

  // Doctor Dashboard Stats
  getDoctorStats: () =>
    apiClient.get<ApiResponse<{ data: DashboardStats }>>("/dashboard/doctor/stats"),

  // Admin Dashboard Stats
  getAdminStats: () =>
    apiClient.get<ApiResponse<{ data: DashboardStats }>>("/dashboard/admin/stats"),
};
