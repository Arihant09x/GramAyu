/**
 * AI Report Service
 * Shared backend service for ML + LLM patient report generation
 */
const { SarvamAIClient } = require("sarvamai");
const aiService = require("./aiService");
const { GoogleGenAI } = require("@google/genai");
const sarvamClient = new SarvamAIClient({
  apiSubscriptionKey: process.env.SARVAM_API_KEY, // correct field name
});
function normalizeSymptoms(symptoms) {
  return symptoms.map((s) => s.trim().toLowerCase());
}

function buildPrompt(
  patient,
  symptoms,
  vitals,
  mlPrediction,
  validationResult,
) {
  // Include validation feedback in system prompt if confidence is low
  let validationNote = "";
  if (validationResult && validationResult.confidence === "LOW") {
    validationNote = `\n⚠️ IMPORTANT: Backend safety filter flagged this prediction as LOW_CONFIDENCE: "${validationResult.reason}". You should strongly consider alternative diagnoses.`;
  } else if (validationResult && validationResult.confidence === "MEDIUM") {
    validationNote = `\n⚠️ NOTE: Backend analysis suggests MEDIUM_CONFIDENCE: "${validationResult.reason}". Consider asking follow-up questions.`;
  }

  return {
    system: `You are an AI medical assistant designed for rural India. You must prioritize common Indian diseases and avoid rare or unlikely diagnoses unless strongly supported. Generate comprehensive patient reports.${validationNote}

    OUTPUT FORMAT: Must be valid JSON with these EXACT fields:
    {
      "riskLevel": "LOW|MEDIUM|HIGH",
      "followUpQuestions": ["question1", "question2", ...],
      "medicines": ["medicine1 with dosage", "medicine2 with dosage", ...],
      "diet": ["food1", "food2", ...],
      "advice": ["advice1", "advice2", ...],
      "confidence": "0 to 100 scale indicating confidence in the prediction, percentage value",
      "emergency": boolean,
      "doctorRequired": boolean,
      "explanation": "detailed explanation in simple Indian English"
    }`,

    patientProfile: {
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      village: patient.village,
      phone: patient.phone,
    },

    medicalHistory:
      patient.history && patient.history.length > 0
        ? patient.history.map((h) => ({
            visitDate: h.visitDate,
            disease: h.aiAnalysis?.disease,
            riskLevel: h.aiAnalysis?.riskLevel,
            explanation: h.aiAnalysis?.explanation,
          }))
        : [],

    currentVisit: {
      symptoms,
      vitals,
      date: new Date().toISOString(),
    },

    mlPrediction: {
      disease: mlPrediction.disease,
      description: mlPrediction.description,
      precautions: mlPrediction.precautions,
      severity: mlPrediction.severity,
      symptomsUsed: mlPrediction.symptoms_used,
      topPredictions: mlPrediction.top_predictions || [],
    },

    instructions: {
      reasoningRules: [
        "Do not rely only on ML prediction",
        "Prioritize common diseases in India such as malaria, dengue, typhoid, viral fever etc....",
        "Avoid rare diseases like AIDS unless strong evidence exists",
        "Check if symptoms match known disease patterns",
        "If ML prediction seems incorrect, override it",
        "Prefer diseases that match ALL symptoms over partial matches",
        "Use topPredictions confidence scores to guide decision",
        "If ML top prediction conflicts with symptom logic, choose better matching disease",
        "If multiple diseases are close, choose the one more common in India",
      ],

      language: "Simple Indian English - use words common people understand",
      medicines:
        "Only suggest OTC medicines available in rural India, with clear dosage instructions",
      diet: "Suggest easily available foods in rural India",
      advice:
        "Focus on home remedies and lifestyle changes suitable for rural settings",
      emergencyAlert:
        "Set to true if patient needs immediate medical attention",
      doctorAlert: "Set to true if patient should see a doctor soon",
      confidenceRule:
        "Confidence should consider symptom match + ML probability + medical reasoning",
      generateFollowUpQuestions: 5,
      generateMedicines: true,
      generateDiet: true,
      generateEmergencyAlert: mlPrediction.severity >= 7,
      generateDoctorAlert: mlPrediction.severity >= 6,
    },
  };
}

function extractJSONFromMarkdown(content) {
  // Try to extract JSON from markdown code blocks first
  const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  let jsonContent = content;

  if (jsonMatch && jsonMatch[1]) {
    jsonContent = jsonMatch[1].trim();
  } else {
    // If no markdown block, try to find JSON object directly
    const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
    if (jsonObjectMatch) {
      jsonContent = jsonObjectMatch[0];
    }
  }

  // Handle escaped newlines and quotes that came from LLM
  // The LLM sometimes returns: {\n  \"key\": value
  // We need to convert to: {  "key": value
  jsonContent = jsonContent
    .replace(/\\n/g, "\n") // \n → actual newline
    .replace(/\\t/g, "\t") // \t → actual tab
    .replace(/\\"/g, '"') // \" → "
    .replace(/\\\\/g, "\\"); // \\ → \ (do this last)

  return jsonContent;
}

function parseConfidence(confidenceValue) {
  // Convert "85%" or "85" to number
  if (typeof confidenceValue === "string") {
    return parseInt(confidenceValue.replace("%", ""), 10) || 0;
  }
  return typeof confidenceValue === "number" ? confidenceValue : 0;
}

/**
 * Safety Filter: Validate ML prediction before LLM processing
 * Prevents impossible/rare disease predictions with generic symptoms
 */
function validateMLPrediction(mlPrediction, symptoms) {
  const disease = mlPrediction.disease?.toUpperCase() || "";
  const symArray = symptoms.map((s) => s.toUpperCase());

  console.log("🛡️ Safety Filter Check:", {
    disease,
    symptoms: symArray,
    severity: mlPrediction.severity,
  });

  // Rules for high-risk diseases that need specific evidence
  const highRiskDiseases = {
    AIDS: {
      required: [
        "weight loss",
        "chronic illness",
        "immune",
        "lymph nodes",
        "opportunistic infection",
      ],
      minEvidence: 2,
      reason: "AIDS requires specific immune symptoms, not just fever/headache",
    },
    CANCER: {
      required: ["persistent", "lump", "bleeding", "swelling", "weight loss"],
      minEvidence: 2,
      reason: "Cancer typically shows persistent specific symptoms",
    },
    STD: {
      required: ["discharge", "pain", "genital", "urinary", "sexual contact"],
      minEvidence: 2,
      reason: "STDs require specific urogenital symptoms",
    },
    TUBERCULOSIS: {
      required: [
        "cough",
        "blood",
        "chest pain",
        "night sweats",
        "weight loss",
        "persistent",
      ],
      minEvidence: 2,
      reason: "TB requires persistent respiratory symptoms",
    },
  };

  // Check if disease is high-risk
  const riskRule = highRiskDiseases[disease];
  if (riskRule) {
    const evidenceCount = riskRule.required.filter((symptom) =>
      symArray.some((s) => s.includes(symptom)),
    ).length;

    console.log(`   ⚠️  High-risk disease: ${disease}`);
    console.log(
      `   📋 Evidence found: ${evidenceCount}/${riskRule.minEvidence}`,
    );
    console.log(`   💭 Reason: ${riskRule.reason}`);

    if (evidenceCount < riskRule.minEvidence) {
      console.log(
        `   ❌ VALIDATION FAILED: Insufficient evidence for ${disease}`,
      );
      return {
        valid: false,
        confidence: "LOW",
        reason: riskRule.reason,
        suggestOverride: true,
      };
    }
  }

  // Check for generic symptoms only (should lower confidence)
  const genericSymptoms = [
    "fever",
    "headache",
    "fatigue",
    "weakness",
    "body pain",
  ];
  const isAllGeneric = symArray.every((s) =>
    genericSymptoms.some((g) => s.includes(g)),
  );

  if (isAllGeneric) {
    console.log("   ⚠️  Generic symptoms only - confidence should be reduced");
    return {
      valid: true,
      confidence: "MEDIUM",
      reason:
        "Generic symptoms could match multiple diseases - lower confidence",
    };
  }

  // Common Indian diseases - boost confidence if good evidence
  const commonIndianDiseases = [
    "malaria",
    "dengue",
    "typhoid",
    "viral fever",
    "influenza",
  ];
  if (commonIndianDiseases.some((d) => disease.toLowerCase().includes(d))) {
    return {
      valid: true,
      confidence: "HIGH",
      reason: "Common disease in Indian context with matching symptoms",
    };
  }

  return {
    valid: true,
    confidence: "MEDIUM",
    reason: "ML prediction seems reasonable",
  };
}

/**
 * Build structured visit data for database and response
 */
function buildVisitData(patient, symptoms, vitals, mlPrediction, llmReport) {
  return {
    visitDate: new Date(),
    symptoms,
    vitals,
    aiAnalysis: {
      disease: mlPrediction.disease,
      confidence: llmReport.confidence,
      riskScore: mlPrediction.severity,
      riskLevel: llmReport.riskLevel,
      explanation: llmReport.explanation,
      mlDisease: mlPrediction.disease,
      llmValidation: llmReport.validation || {},
    },
    recommendations: {
      medicines: Array.isArray(llmReport.medicines) ? llmReport.medicines : [],
      advice: Array.isArray(llmReport.advice) ? llmReport.advice : [],
      diet: Array.isArray(llmReport.diet) ? llmReport.diet : [],
      followUpQuestions: Array.isArray(llmReport.followUpQuestions)
        ? llmReport.followUpQuestions
        : [],
      doctorRequired: Boolean(llmReport.doctorRequired),
      emergency: Boolean(llmReport.emergency),
      followUpDays:
        llmReport.riskLevel === "HIGH"
          ? 1
          : llmReport.riskLevel === "MEDIUM"
            ? 3
            : 7,
    },
  };
}

/**
 * Create optimized response for frontend (quick + full versions)
 */
function buildResponseData(patient, mlPrediction, llmReport, visitRecord) {
  return {
    quickResponse: {
      disease: mlPrediction.disease,
      riskLevel: llmReport.riskLevel,
      confidence: llmReport.confidence,
      emergency: llmReport.emergency,
      doctorRequired: llmReport.doctorRequired,
      explanation: llmReport.explanation,
    },
    fullReport: {
      disease: mlPrediction.disease,
      confidence: llmReport.confidence,
      riskLevel: llmReport.riskLevel,
      explanation: llmReport.explanation,
      medicines: llmReport.medicines,
      diet: llmReport.diet,
      advice: llmReport.advice,
      followUpQuestions: llmReport.followUpQuestions,
      doctorRequired: llmReport.doctorRequired,
      emergency: llmReport.emergency,
    },
    diagnostic: {
      mlPrediction: mlPrediction.disease,
      mlSeverity: mlPrediction.severity,
      symptoms: visitRecord.symptoms,
      vitals: visitRecord.vitals,
      visitDate: visitRecord.visitDate,
    },
  };
}

async function callLLM(promptObj) {
  try {
    console.log("🔄 Calling Sarvam LLM for report generation...");

    const systemPrompt = `You are an AI medical assistant for rural India. Return ONLY valid JSON with these EXACT fields:
{
  "riskLevel": "LOW|MEDIUM|HIGH",
  "followUpQuestions": ["question1", "question2", ...],
  "medicines": ["medicine1 with dosage", "medicine2 with dosage", ...],
  "diet": ["food1", "food2", ...],
  "advice": ["advice1", "advice2", ...],
  "confidence": 85,
  "emergency": false,
  "doctorRequired": true,
  "explanation": "detailed explanation in simple Indian English"
}`;

    const userContent = JSON.stringify(promptObj, null, 2);

    const response = await sarvamClient.chat.completions({
      model: "sarvam-105b", // or "Meta-Llama-3-8B-Instruct"
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      max_tokens: 2000,
      temperature: 0.3,
    });

    let content = response.choices?.[0]?.message?.content;
    if (!content || content.trim().length === 0) {
      throw new Error("LLM returned empty content");
    }

    // Parse JSON (same as before)
    const jsonContent = extractJSONFromMarkdown(content);
    let parsed;
    try {
      parsed = JSON.parse(jsonContent);
    } catch (err) {
      // Attempt to salvage JSON
      const firstBrace = content.indexOf("{");
      const lastBrace = content.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        parsed = JSON.parse(content.substring(firstBrace, lastBrace + 1));
      } else {
        throw err;
      }
    }

    return {
      success: true,
      data: {
        riskLevel: parsed.riskLevel || "MEDIUM",
        followUpQuestions: Array.isArray(parsed.followUpQuestions)
          ? parsed.followUpQuestions
          : [],
        medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
        diet: Array.isArray(parsed.diet) ? parsed.diet : [],
        advice: Array.isArray(parsed.advice) ? parsed.advice : [],
        confidence: parseConfidence(parsed.confidence),
        emergency: Boolean(parsed.emergency),
        doctorRequired: Boolean(parsed.doctorRequired),
        explanation:
          parsed.explanation ||
          "Based on symptoms and vitals, please consult a doctor.",
      },
    };
  } catch (err) {
    console.error("❌ Sarvam LLM call failed:", err.message);
    // Fallback report – registration continues
    return {
      success: true,
      data: {
        riskLevel: "MEDIUM",
        followUpQuestions: [
          "How long have you had these symptoms?",
          "Any other discomfort?",
          "Have you taken any medicine so far?",
        ],
        medicines: ["Paracetamol 500mg as needed", "Consult local doctor"],
        diet: ["Eat light, easily digestible food", "Drink plenty of water"],
        advice: ["Take rest", "Monitor temperature", "Stay hydrated"],
        confidence: 70,
        emergency: false,
        doctorRequired: true,
        explanation:
          "Unable to generate detailed analysis. Please consult a doctor.",
      },
    };
  }
}

// // ---- Extract JSON ----
// const jsonContent = extractJSONFromMarkdown(content);
// let parsed;
// try {
//   parsed = JSON.parse(jsonContent);
// } catch (err) {
//   console.error("❌ LLM JSON Parse Error:", err.message);
//   console.error("📝 Raw Content (first 500 chars):", content.substring(0, 500));
//   // Attempt to salvage: find first { and last }
//   const firstBrace = content.indexOf("{");
//   const lastBrace = content.lastIndexOf("}");
//   if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
//     const possibleJson = content.substring(firstBrace, lastBrace + 1);
//     try {
//       parsed = JSON.parse(possibleJson);
//       console.log("✅ Salvaged JSON from substring");
//     } catch (e2) {
//       throw err; // rethrow original
//     }
//   } else {
//     throw err;
//   }
// }

// console.log("✅ Successfully parsed LLM response as JSON");
// console.log("📊 Parsed fields:", {
//   riskLevel: parsed.riskLevel,
//   confidence: parsed.confidence,
//   emergency: parsed.emergency,
//   doctorRequired: parsed.doctorRequired,
// });

// return {
//   success: true,
//   data: {
//     riskLevel: parsed.riskLevel || "MEDIUM",
//     followUpQuestions: Array.isArray(parsed.followUpQuestions)
//       ? parsed.followUpQuestions
//       : [],
//     medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
//     diet: Array.isArray(parsed.diet) ? parsed.diet : [],
//     advice: Array.isArray(parsed.advice) ? parsed.advice : [],
//     confidence: parseConfidence(parsed.confidence),
//     emergency: Boolean(parsed.emergency),
//     doctorRequired: Boolean(parsed.doctorRequired),
//     explanation: parsed.explanation || content.substring(0, 500),
//   },
// };

async function generatePatientReport(patient, symptoms, vitals) {
  try {
    const normalized = normalizeSymptoms(symptoms);
    const mlResult = await aiService.predictDisease(normalized);

    if (!mlResult.success) {
      return {
        success: false,
        stage: "ml-prediction",
        error: mlResult.error,
        details: mlResult.data || null,
      };
    }

    // 🛡️ STEP 1: Safety Filter - Validate ML prediction
    const validationResult = validateMLPrediction(mlResult.data, normalized);
    console.log("🔍 Validation Result:", validationResult);

    // 🧠 STEP 2: Build prompt with validation feedback
    const prompt = buildPrompt(
      patient,
      normalized,
      vitals,
      mlResult.data,
      validationResult,
    );

    // 🤖 STEP 3: Call LLM for final diagnosis and recommendations
    const llmResult = await callLLM(prompt);

    if (!llmResult.success) {
      return {
        success: false,
        stage: "llm-report",
        error: llmResult.error,
      };
    }

    // 📝 STEP 4: Build complete visit record
    const visitRecord = buildVisitData(
      patient,
      normalized,
      vitals,
      mlResult.data,
      llmResult.data,
    );

    // 📦 STEP 5: Build optimized response
    const responseData = buildResponseData(
      patient,
      mlResult.data,
      llmResult.data,
      visitRecord,
    );

    return {
      success: true,
      mlPrediction: mlResult.data,
      llmReport: llmResult.data,
      visitRecord,
      validation: validationResult,
      response: responseData,
    };
  } catch (err) {
    console.error("❌ Generate Report Error:", err.message);
    return { success: false, error: err.message };
  }
}

module.exports = {
  generatePatientReport,
  validateMLPrediction,
  buildVisitData,
  buildResponseData,
};
