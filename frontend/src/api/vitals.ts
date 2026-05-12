import apiClient from "./client";
import type { ApiResponse, Vitals } from "../types";

export const vitalsAPI = {
  // Get patient vitals
  getPatientVitals: (patientId: string) =>
    apiClient.get<ApiResponse<Vitals>>(`/iot/vitals/${patientId}`),

  // Get all patients vitals (for monitoring)
  getAllVitals: () =>
    apiClient.get<ApiResponse<Record<string, Vitals>>>("/iot/vitals"),

  // Submit vitals from IoT device
  submitVitals: (patientId: string, vitals: Vitals) =>
    apiClient.post<ApiResponse<Vitals>>(`/iot/vitals/${patientId}`, vitals),
};
