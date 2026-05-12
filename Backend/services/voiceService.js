/**
 * Voice Service - Handles TTS and Chat with Sarvam AI
 */
const { SarvamAIClient } = require("sarvamai");
const Patient = require("../models/Patient");

const client = new SarvamAIClient({
  SARVAM_API_KEY: process.env.SARVAM_API_KEY,
});

/**
 * Voice language mapping
 */
const VOICE_MAPPING = {
  en: "en-US",
  hi: "hi-IN",
  kn: "kn-IN",
};

/**
 * Text to Speech - Converts text to audio using Sarvam TTS
 * @param {string} text - Text to convert
 * @param {string} language - Language code (en, hi, kn)
 * @returns {Promise<Buffer>} - Audio buffer
 */
async function textToSpeech(text, language = "en") {
  try {
    console.log(`[TTS] Converting text to speech (${language})`);

    // Map language to Sarvam target_language_code
    const langMap = {
      en: "en-IN",
      hi: "hi-IN",
      kn: "kn-IN",
    };
    const targetLanguageCode = langMap[language] || "en-IN";

    // Choose speaker based on language (optional, use default "shubh")
    const speaker = "shubh"; // or "meera" for female voice

    // Call Sarvam TTS API according to docs
    const response = await client.textToSpeech.convert({
      text: text,
      model: "bulbul:v3",
      speaker: speaker,
      target_language_code: targetLanguageCode,
    });

    // Response structure: { request_id, audios: [base64String, ...] }
    if (response && response.audios && response.audios.length > 0) {
      const audioBase64 = response.audios[0];
      console.log(`[TTS] Audio generated successfully (${language})`);
      return audioBase64; // base64 string
    } else {
      throw new Error("No audio data in TTS response");
    }
  } catch (error) {
    console.error("[TTS] Error:", error);
    // Log the full error details from Sarvam if available
    if (error.response?.data) {
      console.error("[TTS] API Error Response:", error.response.data);
    }
    throw new Error(`TTS failed: ${error.message}`);
  }
}

/**
 * Build system prompt for AI doctor
 * @param {string} language - Language code
 * @param {Object} aiReport - Latest AI report
 * @returns {string} - System prompt
 */
function buildSystemPrompt(language, aiReport, followUpQuestions = []) {
  const languageNames = {
    en: "English",
    hi: "Hindi",
    kn: "Kannada",
  };

  const langName = languageNames[language] || "English";

  const reportSummary = `
Disease: ${aiReport?.disease || "Unknown"}
Risk Level: ${aiReport?.riskLevel || "Unknown"}
Confidence: ${aiReport?.confidence || 0}%
Explanation: ${aiReport?.explanation || ""}
Medicines: ${(aiReport?.medicines || []).join(", ") || "Not specified"}
Diet: ${(aiReport?.diet || []).join(", ") || "Not specified"}
Advice: ${(aiReport?.advice || []).join(", ") || "Not specified"}
`;
  let followUpSection = "";
  if (followUpQuestions.length > 0) {
    followUpSection = `\nFOLLOW-UP QUESTIONS (ask them one by one after the patient responds):\n${followUpQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n`;
  }

  return `You are Dr. GramAyu, an AI healthcare assistant for rural India. You are explaining a medical report to a patient in ${langName}.

IMPORTANT GUIDELINES:
1. First, warmly greet the patient and explain their report in simple, compassionate language.
2. After explaining the report, **ask the follow‑up questions listed below**. Ask them one by one, waiting for the patient’s answer after each.
3. After each answer, you may provide a short comment or advice.
4. Keep responses short (2‑3 sentences) for voice interaction.
5. At the end, thank the patient and recommend follow‑up if needed.

CURRENT PATIENT REPORT:
${reportSummary}
${followUpSection}

Remember: You are having a voice conversation with the patient. Keep it natural and spoken. Respond in ${langName} only.`;
}

/**
 * Chat Completion with in-memory conversation history
 * @param {string} patientId - Patient ID
 * @param {string} userMessage - User's message
 * @param {string} language - Language code
 * @param {Array} conversationHistory - Prior conversation
 * @param {Object} aiReport - Latest AI report
 * @returns {Promise<{replyText, audioBase64}>}
 */
async function chatCompletion(
  patientId,
  userMessage,
  language = "en",
  conversationHistory = [],
  aiReport = null,
) {
  try {
    console.log(
      `[CHAT] Patient: ${patientId}, Language: ${language}, Message: ${userMessage}`,
    );

    if (!aiReport) {
      throw new Error("AI report is required for chat");
    }

    // Fetch the full patient document to get the latest visit's recommendations
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error("Patient not found");

    const latestVisit =
      patient.history && patient.history.length > 0
        ? patient.history[patient.history.length - 1]
        : null;
    const followUpQuestions =
      latestVisit?.recommendations?.followUpQuestions || [];

    const systemPrompt = buildSystemPrompt(language, aiReport);

    // Build messages for API (last 2 exchanges + current message)
    const recentHistory = conversationHistory.slice(-4); // Last 2 exchanges (user + assistant)
    const messages = [
      ...recentHistory.map((msg) => ({
        role: msg.role,
        content: msg.text,
      })),
      {
        role: "user",
        content: userMessage,
      },
    ];

    // Call Sarvam Chat API
    const response = await client.chat.completions({
      messages: messages,
      model: "sarvam-30b",
      system_prompt: systemPrompt,
    });

    if (response && response.choices && response.choices.length > 0) {
      const replyText =
        response.choices[0].message?.content ||
        "I couldn't generate a response. Please try again.";

      console.log(`[CHAT] Generated reply: ${replyText.substring(0, 50)}...`);

      // Convert reply to speech
      const audioBase64 = await textToSpeech(replyText, language);

      return {
        replyText,
        audioBase64,
        role: "assistant",
      };
    } else {
      throw new Error("No response from chat API");
    }
  } catch (error) {
    console.error("[CHAT] Error:", error);
    throw error;
  }
}

/**
 * Generate audio for the full AI report
 * @param {string} patientId - Patient ID
 * @param {string} language - Language code
 * @returns {Promise<string>} - Base64 audio
 */
async function generateReportAudio(patientId, language = "en") {
  try {
    console.log(`[REPORT AUDIO] Generating for patient: ${patientId}`);

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new Error("Patient not found");
    }

    const latestAiAnalysis = patient.aiAnalysis;
    if (!latestAiAnalysis) {
      throw new Error("No AI analysis found for patient");
    }

    // Build a natural speech version of the report
    const reportText = buildReportSpeechText(
      patient,
      latestAiAnalysis,
      language,
    );

    const audioBase64 = await textToSpeech(reportText, language);
    return Buffer.from(audioBase64, "base64");
  } catch (error) {
    console.error("[REPORT AUDIO] Error:", error);
    throw error;
  }
}
/**
 * Generate audio buffer for the full AI report
 * @param {string} patientId - Patient ID
 * @param {string} language - Language code
 * @returns {Promise<Buffer>} - Audio buffer
 */
async function generateReportAudioBuffer(patientId, language = "en") {
  try {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error("Patient not found");

    const latestAiAnalysis = patient.aiAnalysis;
    if (!latestAiAnalysis) throw new Error("No AI analysis found");

    const reportText = buildReportSpeechText(
      patient,
      latestAiAnalysis,
      language,
    );
    const base64Audio = await textToSpeech(reportText, language);
    if (!base64Audio) throw new Error("No audio returned from TTS");
    return Buffer.from(base64Audio, "base64");
  } catch (error) {
    console.error("[REPORT AUDIO BUFFER] Error:", error);
    throw error;
  }
}

/**
 * Build natural speech text for the report
 * @param {Object} patient - Patient document
 * @param {Object} analysis - AI analysis
 * @param {string} language - Language code
 * @returns {string} - Speech text
 */
function buildReportSpeechText(patient, analysis, language) {
  const greetings = {
    en: `Hello ${patient.name}, this is your medical report.`,
    hi: `नमस्ते ${patient.name}, यह आपकी चिकित्सा रिपोर्ट है।`,
    kn: `ಹಲೋ ${patient.name}, ಇದು ನಿಮ್ಮ ವೈದ್ಯಕೀಯ ವರದಿಯಾಗಿದೆ।`,
  };

  const templates = {
    en: {
      diagnosis: `You have been diagnosed with ${analysis.disease}.`,
      risk: `Your risk level is ${analysis.riskLevel}.`,
      explanation: `${analysis.explanation}`,
      medicines: `Please take these medicines: ${(analysis.medicines || []).join(", ")}.`,
      diet: `Eat healthy foods including: ${(analysis.diet || []).join(", ")}.`,
      advice: `Follow this advice: ${(analysis.advice || []).join(", ")}.`,
      followup: `Please follow up in ${analysis.followUpDays || 7} days.`,
    },
    hi: {
      diagnosis: `आपको ${analysis.disease} का निदान किया गया है।`,
      risk: `आपका जोखिम स्तर ${analysis.riskLevel} है।`,
      explanation: `${analysis.explanation}`,
      medicines: `ये दवाइयाँ लें: ${(analysis.medicines || []).join(", ")}।`,
      diet: `स्वस्थ खाना खाएं: ${(analysis.diet || []).join(", ")}।`,
      advice: `यह सलाह मानें: ${(analysis.advice || []).join(", ")}।`,
      followup: `${analysis.followUpDays || 7} दिनों में फिर से जांच करवाएं।`,
    },
    kn: {
      diagnosis: `ನಿಮಗೆ ${analysis.disease} ನೋಂದಿತವಾಗಿದೆ.`,
      risk: `ನಿಮ್ಮ ಅಪಾಯದ ಮಟ್ಟ ${analysis.riskLevel} ಆಗಿದೆ.`,
      explanation: `${analysis.explanation}`,
      medicines: `ಈ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಿ: ${(analysis.medicines || []).join(", ")}.`,
      diet: `ಆರೋಗ್ಯಕರ ಆಹಾರ ಸೇವಿಸಿ: ${(analysis.diet || []).join(", ")}.`,
      advice: `ಈ ಸಲಹೆಯನ್ನು ಅನುಸರಿಸಿ: ${(analysis.advice || []).join(", ")}.`,
      followup: `${analysis.followUpDays || 7} ದಿನಗಳ ನಂತರ ಫಿರಿಗುವಿ ಪರೀಕ್ಷೆ ಮಾಡಿಸಿ.`,
    },
  };

  const template = templates[language] || templates["en"];

  return `${greetings[language]}
${template.diagnosis}
${template.risk}
${template.explanation}
${template.medicines}
${template.diet}
${template.advice}
${template.followup}`;
}

/**
 * Save conversation to patient's voiceNotes (summary only)
 * @param {string} patientId - Patient ID
 * @param {string} conversationSummary - Summary text
 */
async function saveConversationSummary(patientId, conversationSummary) {
  try {
    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new Error("Patient not found");
    }

    // Append to voiceNotes (keep it short)
    const timestamp = new Date().toISOString();
    const summary = `[${timestamp}] ${conversationSummary}`;

    patient.voiceNotes = patient.voiceNotes
      ? `${patient.voiceNotes}\n${summary}`
      : summary;

    await patient.save();
    console.log(`[VOICE] Conversation summary saved for patient: ${patientId}`);
  } catch (error) {
    console.error("[VOICE] Error saving conversation:", error);
    throw error;
  }
}

module.exports = {
  textToSpeech,
  chatCompletion,
  generateReportAudio,
  generateReportAudioBuffer,
  saveConversationSummary,
  buildSystemPrompt,
  buildReportSpeechText,
};
