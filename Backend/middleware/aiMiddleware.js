/**
 * AI Service Middleware
 * Handles ML prediction + LLM integration for patient reports
 */
const { SarvamAIClient } = require("sarvamai");

const client = new SarvamAIClient({
  apiKey: process.env.LLM_API_KEY,
});

const aiService = require("../services/aiService");
const aiReportService = require("../services/aiReportService");
const Patient = require("../models/Patient");
/**
 * Middleware to check AI service health
 */
async function checkAIServiceHealth(req, res, next) {
  try {
    const isHealthy = await aiService.healthCheck();

    if (!isHealthy) {
      return res.status(503).json({
        success: false,
        error: "AI Service is unavailable. Please try again later.",
      });
    }

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to verify AI Service status",
    });
  }
}

/**
 * Get disease prediction from ML model
 * Input: symptoms array
 * Output: disease, description, precautions, severity
 */
async function predictDisease(req, res) {
  try {
    const { symptoms } = req.body;

    if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Symptoms must be a non-empty array",
      });
    }

    const result = await aiService.predictDisease(symptoms);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
      });
    }

    res.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    console.error("Error predicting disease:", error);
    res.status(500).json({
      success: false,
      error: "Failed to predict disease",
    });
  }
}

/**
 * Get prediction + generate comprehensive patient report using LLM + Save to DB
 */
async function generatePatientReport(req, res) {
  try {
    const { patientId, symptoms, vitals } = req.body;

    // Validate input
    if (!patientId) {
      return res.status(400).json({
        success: false,
        error: "Patient ID is required",
      });
    }

    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Symptoms are required",
      });
    }

    // Step 1: Get patient details from DB
    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Step 2: Get ML prediction
    console.log("🔍 Getting ML prediction for:", symptoms.join(", "));
    const mlPrediction = await aiService.predictDisease(symptoms);

    if (!mlPrediction.success) {
      return res.status(400).json({
        success: false,
        error: "ML prediction failed: " + mlPrediction.error,
      });
    }

    console.log(
      `✅ ML Prediction: ${mlPrediction.data.disease} (Severity: ${mlPrediction.data.severity})`,
    );

    // Step 3: Get patient's medical history
    const patientHistory =
      patient.history && patient.history.length > 0
        ? patient.history.map((h) => ({
            visitDate: h.visitDate,
            disease: h.aiAnalysis?.disease,
            severity: h.aiAnalysis?.riskScore,
            medicines: h.recommendations?.medicines,
            diagnosis: h.aiAnalysis?.explanation,
          }))
        : [];

    const reportResult = await aiReportService.generatePatientReport(
      patient,
      symptoms,
      vitals || {},
    );

    if (!reportResult.success) {
      console.error("⚠️ AI report generation failed:", reportResult.error);
      return res.status(500).json({
        success: false,
        error: "Failed to generate AI patient report",
        details: reportResult.error,
      });
    }

    const { mlPrediction: mlResult, llmReport } = reportResult;

    const visitRecord = {
      visitDate: new Date(),
      symptoms,
      vitals: vitals || {},
      aiAnalysis: {
        disease: mlResult.disease,
        confidence: llmReport.confidence,
        riskScore: mlResult.severity,
        riskLevel: llmReport.riskLevel,
        explanation: llmReport.explanation,
      },
      recommendations: {
        medicines: llmReport.medicines,
        advice: llmReport.advice,
        diet: llmReport.diet,
        followUpQuestions: llmReport.followUpQuestions,
        doctorRequired: llmReport.doctorRequired,
        emergency: llmReport.emergency,
      },
    };

    if (!patient.history) {
      patient.history = [];
    }
    patient.history.push(visitRecord);

    if (llmReport.emergency) {
      patient.isEmergency = true;
      patient.status = "IN_PROGRESS";
    } else if (llmReport.doctorRequired) {
      patient.isDoctorRequired = true;
      patient.status = "IN_PROGRESS";
    }

    await patient.save();

    res.json({
      success: true,
      data: {
        patientId: patient._id,
        mlPrediction: mlResult,
        llmReport,
        saved: true,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error generating patient report:", error);
    res.status(500).json({
      success: false,
      error: "Failed to generate patient report",
    });
  }
}

/**
 * Call LLM service (Sarvam AI or similar)
 */
async function callLLM(promptObj) {
  try {
    const response = await client.chat.completions({
      model: "sarvam-30b",
      messages: [
        {
          role: "user",
          content: JSON.stringify(promptObj),
        },
      ],
    });

    let content = response.choices[0].message.content;

    let parsed;

    try {
      parsed = JSON.parse(content);
    } catch (e) {
      parsed = {
        explanation: content,
        riskLevel: "UNKNOWN",
        medicines: [],
        diet: [],
        advice: [],
        emergency: false,
        doctorRequired: false,
      };
    }

    return { success: true, data: parsed };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Get valid symptoms list
 */
async function getSymptoms(req, res) {
  try {
    const result = await aiService.getValidSymptoms();

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
      });
    }

    res.json({
      success: true,
      total: result.total,
      symptoms: result.symptoms,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch symptoms",
    });
  }
}

/**
 * Get valid diseases list
 */
async function getDiseases(req, res) {
  try {
    const result = await aiService.getValidDiseases();

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
      });
    }

    res.json({
      success: true,
      total: result.total,
      diseases: result.diseases,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch diseases",
    });
  }
}

/**
 * Get patient's complete medical history
 */
async function getPatientHistory(req, res) {
  try {
    const { patientId } = req.params;

    if (!patientId) {
      return res.status(400).json({
        success: false,
        error: "Patient ID is required",
      });
    }

    const patient = await Patient.findById(patientId).select(
      "name age gender village history",
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    res.json({
      success: true,
      data: {
        patient: {
          id: patient._id,
          name: patient.name,
          age: patient.age,
          gender: patient.gender,
          village: patient.village,
        },
        historyCount: patient.history ? patient.history.length : 0,
        history: patient.history || [],
      },
    });
  } catch (error) {
    console.error("Error fetching patient history:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch patient history",
    });
  }
}

/**
 * Get specific visit record
 */
async function getVisitRecord(req, res) {
  try {
    const { patientId, visitIndex } = req.params;

    if (!patientId || visitIndex === undefined) {
      return res.status(400).json({
        success: false,
        error: "Patient ID and visit index are required",
      });
    }

    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    const visit = patient.history[parseInt(visitIndex)];

    if (!visit) {
      return res.status(404).json({
        success: false,
        error: "Visit record not found",
      });
    }

    res.json({
      success: true,
      data: visit,
    });
  } catch (error) {
    console.error("Error fetching visit record:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch visit record",
    });
  }
}

module.exports = {
  checkAIServiceHealth,
  predictDisease,
  generatePatientReport,
  getSymptoms,
  getDiseases,
  getPatientHistory,
  getVisitRecord,
};
