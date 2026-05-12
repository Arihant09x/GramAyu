import apiClient from "./client";
import type { ApiResponse, Patient, AIReport } from "../types";

export const patientAPI = {
  // Add new patient
  addPatient: (data: Partial<Patient>) =>
    apiClient.post<ApiResponse<Patient>>("/patient/add-patient", data),

  // Search patient
  searchPatient: (name: string) =>
    apiClient.get<ApiResponse<{ exists: boolean; patient?: Patient }>>(
      "/patient/search",
      {
        params: { name },
      },
    ),

  // Get my patients (for operator)
  getMyPatients: () => apiClient.get<ApiResponse<Patient[]>>("/patient/my"),

  // Get all patients (for admin)
  getAllPatients: () => apiClient.get<ApiResponse<Patient[]>>("/patient/"),

  // Get single patient
  getPatient: (id: string) =>
    apiClient.get<ApiResponse<Patient>>(`/patient/${id}`),

  // Get doctors for operator
  // Get doctors for operator (fixed)
  getDoctors: () =>
    apiClient.get<
      ApiResponse<{
        doctors: Array<{
          _id: string;
          name: string;
          email: string;
          role: string;
          profilePic: string;
        }>;
      }>
    >("/patient/doctors"),

  // Add visit (AI report generation)
  addVisit: (patientId: string, data: { symptoms: string[]; vitals: any }) =>
    apiClient.post<ApiResponse<{ patient: Patient; report: AIReport }>>(
      `/patient/add-visit/${patientId}`,
      data,
    ),

  // Update patient
  updatePatient: (id: string, data: Partial<Patient>) =>
    apiClient.put<ApiResponse<Patient>>(`/patient/${id}`, data),

  // Assign doctor
  assignDoctor: (patientId: string, doctorId: string) =>
    apiClient.put<ApiResponse<Patient>>(`/patient/assign-doctor/${patientId}`, {
      doctorId,
    }),
};
