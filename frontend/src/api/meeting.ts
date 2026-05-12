/**
 * Meeting API - Frontend wrapper for meeting endpoints
 */
import apiClient from "./client";

export const meetingAPI = {
  /**
   * Operator proposes a new meeting
   */
  propose: async (patientId: string, proposedDate: string) => {
    const response = await apiClient.post("/meeting/propose", {
      patientId,
      proposedDate,
    });
    return response.data;
  },

  /**
   * Doctor accepts a meeting proposal
   */
  accept: async (meetingId: string) => {
    const response = await apiClient.put(`/meeting/${meetingId}/accept`);
    return response.data;
  },

  /**
   * Doctor reschedules a meeting
   */
  reschedule: async (meetingId: string, finalDate: string, reason?: string) => {
    const response = await apiClient.put(`/meeting/${meetingId}/reschedule`, {
      finalDate,
      reason,
    });
    return response.data;
  },

  /**
   * Get meeting for a specific patient
   */
  getByPatient: async (patientId: string) => {
    const response = await apiClient.get(`/meeting/patient/${patientId}`);
    return response.data;
  },

  /**
   * Get all pending meetings for a doctor
   */
  getDoctorPending: async (doctorId: string, status: string = "PENDING") => {
    const response = await apiClient.get(
      `/meeting/doctor/${doctorId}?status=${status}`,
    );
    return response.data;
  },

  /**
   * Get all meetings for a doctor (all statuses)
   */
  getDoctorAll: async (doctorId: string) => {
    const response = await apiClient.get(`/meeting/doctor/${doctorId}`);
    return response.data;
  },

  /**
   * Mark meeting as completed
   */
  complete: async (meetingId: string) => {
    const response = await apiClient.put(`/meeting/${meetingId}/complete`);
    return response.data;
  },

  /**
   * Cancel a pending meeting
   */
  cancel: async (meetingId: string) => {
    const response = await apiClient.delete(`/meeting/${meetingId}`);
    return response.data;
  },
};
