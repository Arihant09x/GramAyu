/**
 * Voice API - Frontend wrapper for voice endpoints
 */
import apiClient from "./client";

export const voiceAPI = {
  /**
   * Get audio of the full AI report (TTS) - returns a Blob
   */
  getReportAudio: async (patientId: string, language: string = "en") => {
    const response = await apiClient.get(`/voice/report/${patientId}`, {
      params: { language },
      responseType: "blob", // important
    });
    return response.data; // Blob
  },

  /**
   * Chat with the AI doctor - returns JSON (contains audioBase64)
   */
  chat: async (
    patientId: string,
    message: string,
    language: string = "en",
    conversationHistory: Array<{ role: string; text: string }> = [],
  ) => {
    const response = await apiClient.post("/voice/chat", {
      patientId,
      message,
      language,
      conversationHistory,
    });
    return response.data; // JSON with success, replyText, audioBase64
  },

  /**
   * Save conversation summary to patient's voiceNotes
   */
  saveConversation: async (patientId: string, conversationSummary: string) => {
    const response = await apiClient.post("/voice/save-conversation", {
      patientId,
      conversationSummary,
    });
    return response.data;
  },

  /**
   * Clear conversation history for a patient
   */
  clearHistory: async (patientId: string) => {
    const response = await apiClient.delete(
      `/voice/clear-history/${patientId}`,
    );
    return response.data;
  },
};
