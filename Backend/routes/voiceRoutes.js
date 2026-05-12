/**
 * Voice Routes - Handles voice chat and TTS for AI reports
 */
const router = require("express").Router();
const Patient = require("../models/Patient");
const { auth } = require("../middleware/auth");
const voiceService = require("../services/voiceService");

/**
 * In-memory storage for conversation history (session-based)
 * Key: patientId, Value: array of {role, text}
 */
const conversationHistory = {};

/**
 * GET /voice/report/:patientId
 * Get text-to-speech audio of the latest AI report
 */
router.get("/report/:patientId", auth, async (req, res) => {
  try {
    const { patientId } = req.params;
    const { language = "en" } = req.query;

    console.log(`[VOICE-REPORT] Patient: ${patientId}, Language: ${language}`);

    if (!["en", "hi", "kn"].includes(language)) {
      return res.status(400).json({
        success: false,
        error: "Invalid language. Use: en, hi, kn",
      });
    }

    // Verify patient exists and user has access
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Check authorization: operator who created patient or admin
    if (
      patient.createdBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to access this patient",
      });
    }

    if (!patient.aiAnalysis) {
      return res.status(400).json({
        success: false,
        error: "No AI analysis available for this patient",
      });
    }

    // Generate audio
    const audioBase64 = await voiceService.generateReportAudioBuffer(
      patientId,
      language,
    );

    res.set("Content-Type", "audio/mpeg");
    res.send(audioBase64);
  } catch (error) {
    console.error("[VOICE-REPORT] Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to generate report audio",
    });
  }
});

/**
 * POST /voice/chat
 * Chat with the AI doctor about the patient's AI report
 * Body: { patientId, message, language, conversationHistory }
 */
router.post("/chat", auth, async (req, res) => {
  try {
    const {
      patientId,
      message,
      language = "en",
      conversationHistory: clientHistory,
    } = req.body;

    console.log(`[VOICE-CHAT] Patient: ${patientId}, Language: ${language}`);

    if (!message || message.trim() === "") {
      return res.status(400).json({
        success: false,
        error: "Message is required",
      });
    }

    if (!["en", "hi", "kn"].includes(language)) {
      return res.status(400).json({
        success: false,
        error: "Invalid language. Use: en, hi, kn",
      });
    }

    // Verify patient exists and user has access
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Check authorization
    if (
      patient.createdBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to access this patient",
      });
    }

    if (!patient.aiAnalysis) {
      return res.status(400).json({
        success: false,
        error: "No AI analysis available for this patient",
      });
    }

    // Get conversation history for this patient (merge with client-sent history)
    const sessionHistory = conversationHistory[patientId] || [];
    const mergedHistory = clientHistory || sessionHistory;

    // Call voice service chat
    const response = await voiceService.chatCompletion(
      patientId,
      message,
      language,
      mergedHistory,
      patient.aiAnalysis,
    );

    // Update in-memory conversation history
    mergedHistory.push({ role: "user", text: message });
    mergedHistory.push({ role: "assistant", text: response.replyText });

    // Keep only last 10 exchanges (20 messages) to avoid memory bloat
    if (mergedHistory.length > 20) {
      mergedHistory.splice(0, mergedHistory.length - 20);
    }

    conversationHistory[patientId] = mergedHistory;

    res.json({
      success: true,
      replyText: response.replyText,
      audioBase64: response.audioBase64,
      updatedHistory: mergedHistory,
      patient: {
        id: patient._id,
        name: patient.name,
      },
    });
  } catch (error) {
    console.error("[VOICE-CHAT] Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to generate chat response",
    });
  }
});

/**
 * POST /voice/save-conversation
 * Save conversation summary to patient's voiceNotes
 * Body: { patientId, conversationSummary }
 */
router.post("/save-conversation", auth, async (req, res) => {
  try {
    const { patientId, conversationSummary } = req.body;

    if (!patientId || !conversationSummary) {
      return res.status(400).json({
        success: false,
        error: "patientId and conversationSummary are required",
      });
    }

    // Verify patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Check authorization
    if (
      patient.createdBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to access this patient",
      });
    }

    // Save conversation summary
    await voiceService.saveConversationSummary(patientId, conversationSummary);

    // Clear session history for this patient
    delete conversationHistory[patientId];

    res.json({
      success: true,
      message: "Conversation saved successfully",
      patient: {
        id: patient._id,
        name: patient.name,
        voiceNotes: patient.voiceNotes,
      },
    });
  } catch (error) {
    console.error("[VOICE-SAVE] Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to save conversation",
    });
  }
});

/**
 * DELETE /voice/clear-history/:patientId
 * Clear conversation history for a patient
 */
router.delete("/clear-history/:patientId", auth, async (req, res) => {
  try {
    const { patientId } = req.params;

    // Verify patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Check authorization
    if (
      patient.createdBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to access this patient",
      });
    }

    // Clear conversation history
    delete conversationHistory[patientId];

    res.json({
      success: true,
      message: "Conversation history cleared",
    });
  } catch (error) {
    console.error("[VOICE-CLEAR] Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to clear history",
    });
  }
});

module.exports = router;
