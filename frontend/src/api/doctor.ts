import apiClient from "./client";
import type { ApiResponse, Patient } from "../types";

export const doctorAPI = {
  // Get my patients
  getMyPatients: () =>
    apiClient.get<ApiResponse<Patient[]>>("/doctor/patients"),

  // Get single patient
  getPatient: (id: string) =>
    apiClient.get<ApiResponse<Patient>>(`/doctor/patient/${id}`),

  // Update patient treatment
  updateTreatment: (
    patientId: string,
    data: {
      symptoms?: string[];
      medicines?: string[];
      doctorNotes?: string;
      advice?: string[];
      diet?: string[];
      status?: string;
    },
  ) =>
    apiClient.put<ApiResponse<Patient>>(`/doctor/patient/${patientId}`, data),

  // Mark patient as completed
  completePatient: (patientId: string) =>
    apiClient.put<ApiResponse<Patient>>(
      `/doctor/patient/${patientId}/complete`,
      {},
    ),
};
