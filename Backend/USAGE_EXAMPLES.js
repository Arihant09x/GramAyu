/**
 * PRACTICAL USAGE EXAMPLES
 * How to use AI integration in your Node.js routes
 */

const express = require("express");
const axios = require("axios");
const aiService = require("../services/aiService");

// ============================================================================
// EXAMPLE 1: Simple Symptom Check in Patient Routes
// ============================================================================

const patientController = {
  /**
   * Check symptoms and get disease prediction
   * Usage: POST /api/patient/check-symptoms
   */
  async checkSymptoms(req, res) {
    try {
      const { symptoms } = req.body;

      // Validate
      if (!symptoms || symptoms.length === 0) {
        return res.status(400).json({
          success: false,
          error: "Please provide at least one symptom",
        });
      }

      // Get prediction from AI service
      const prediction = await aiService.predictDisease(symptoms);

      if (!prediction.success) {
        return res.status(400).json({
          success: false,
          error: prediction.error,
          suggestions:
            "Please use valid symptoms like: chest_pain, breathlessness, etc.",
        });
      }

      // Return prediction to frontend
      res.json({
        success: true,
        data: prediction.data,
      });
    } catch (error) {
      console.error("Symptom check error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to check symptoms",
      });
    }
  },
};

// ============================================================================
// EXAMPLE 2: Full Patient Report Generation
// ============================================================================

const reportController = {
  /**
   * Generate comprehensive patient report
   * Usage: POST /api/patient/generate-report
   *
   * This should be used in your patient visit endpoint
   */
  async generateReport(req, res) {
    try {
      const { patientId, symptoms } = req.body;

      // 1. Get patient details from MongoDB
      // const patient = await Patient.findById(patientId);

      // For demo, use sample patient
      const patient = {
        name: "Rajesh Kumar",
        age: 45,
        gender: "Male",
        medicalHistory: ["Diabetes", "Hypertension"],
      };

      // 2. Validate symptoms
      if (!symptoms || symptoms.length === 0) {
        return res.status(400).json({
          success: false,
          error: "Symptoms are required",
        });
      }

      // 3. Get AI prediction
      console.log(`🔍 Getting ML prediction for: ${symptoms.join(", ")}`);
      const mlPrediction = await aiService.predictDisease(symptoms);

      if (!mlPrediction.success) {
        return res.status(400).json({
          success: false,
          error: mlPrediction.error,
        });
      }

      console.log(
        `✅ ML Prediction: ${mlPrediction.data.disease} (Severity: ${mlPrediction.data.severity})`,
      );

      // 4. Call LLM for comprehensive report
      console.log("📝 Generating comprehensive report via LLM...");
      const llmReport = await generateLLMReport(
        patient,
        symptoms,
        mlPrediction.data,
      );

      // 5. Check severity and send alerts if needed
      if (mlPrediction.data.severity >= 7) {
        console.log("🚨 HIGH SEVERITY - Sending emergency alert");
        // await sendEmergencyAlert(patient, mlPrediction.data);
      }

      if (mlPrediction.data.severity >= 6) {
        console.log("⚠️ MEDIUM-HIGH SEVERITY - Notifying doctor");
        // await notifyDoctor(patient, mlPrediction.data);
      }

      // 6. Save to database (optional)
      // const report = await PatientReport.create({
      //   patient: patientId,
      //   symptoms,
      //   mlPrediction: mlPrediction.data,
      //   llmReport,
      //   status: mlPrediction.data.severity >= 7 ? 'URGENT' : 'NORMAL'
      // });

      // 7. Return combined response
      res.json({
        success: true,
        data: {
          patient: {
            name: patient.name,
            age: patient.age,
            gender: patient.gender,
          },
          mlPrediction: mlPrediction.data,
          llmReport: llmReport,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error("Report generation error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to generate report",
      });
    }
  },
};

// ============================================================================
// EXAMPLE 3: LLM Integration
// ============================================================================

async function generateLLMReport(patient, symptoms, mlPrediction) {
  try {
    const LLM_API_KEY = process.env.LLM_API_KEY;

    if (!LLM_API_KEY) {
      console.warn(
        "⚠️ LLM_API_KEY not configured - returning ML prediction only",
      );
      return null;
    }

    const prompt = {
      system: `You are a rural healthcare AI assistant. Generate a comprehensive patient report based on ML prediction.
      
      OUTPUT MUST BE VALID JSON with EXACT fields:
      {
        "riskLevel": "LOW|MEDIUM|HIGH",
        "followUpQuestions": ["question1", "question2", ...],
        "medicines": ["medicine1 with dosage", ...],
        "diet": ["food1", "food2", ...],
        "advice": ["advice1", "advice2", ...],
        "emergency": boolean,
        "doctorRequired": boolean,
        "explanation": "detailed explanation"
      }`,

      patient: {
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        history: patient.medicalHistory,
      },

      symptoms: symptoms,

      diagnosis: {
        disease: mlPrediction.disease,
        severity: mlPrediction.severity,
        description: mlPrediction.description,
        precautions: mlPrediction.precautions,
      },

      instructions: {
        language: "Simple Indian English - use common words",
        followUpQuestions: 5,
        medicines: 3,
        dietItems: 5,
        adviceItems: 4,
        emergencyAlert: mlPrediction.severity >= 7,
        doctorAlert: mlPrediction.severity >= 6,
      },
    };

    const response = await axios.post(
      process.env.LLM_API_URL || "https://api.sarvam.ai/generate",
      {
        model: "Sarvam-2B",
        prompt: JSON.stringify(prompt),
        max_tokens: 2048,
      },
      {
        headers: {
          "api-subscription-key": LLM_API_KEY,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      },
    );

    // Parse response
    let reportData;
    try {
      reportData = JSON.parse(response.data.generatedText);
    } catch (e) {
      reportData = {
        explanation: response.data.generatedText,
        riskLevel: "UNKNOWN",
        medicines: [],
        diet: [],
        advice: [],
        emergency: mlPrediction.severity >= 7,
        doctorRequired: mlPrediction.severity >= 6,
      };
    }

    return reportData;
  } catch (error) {
    console.error("LLM error:", error.message);
    return null; // Fallback to ML prediction only
  }
}

// ============================================================================
// EXAMPLE 4: Doctor Routes - Get Patient Reports
// ============================================================================

const doctorController = {
  /**
   * Get all reports for a patient
   * Usage: GET /api/doctor/patient/:id/reports
   */
  async getPatientReports(req, res) {
    try {
      const { id } = req.params;

      // const reports = await PatientReport.find({ patient: id })
      //   .sort({ createdAt: -1 });

      // For demo
      const reports = [];

      res.json({
        success: true,
        reports: reports,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to fetch reports",
      });
    }
  },

  /**
   * Get specific report details
   * Usage: GET /api/doctor/reports/:reportId
   */
  async getReportDetails(req, res) {
    try {
      const { reportId } = req.params;

      // const report = await PatientReport.findById(reportId);

      // For demo
      const report = {
        id: reportId,
        patient: "Rajesh Kumar",
        symptoms: ["chest_pain", "breathlessness"],
        mlPrediction: {
          disease: "Heart attack",
          severity: 7,
        },
        llmReport: {
          riskLevel: "HIGH",
          emergency: true,
          doctorRequired: true,
        },
        date: new Date(),
      };

      res.json({
        success: true,
        report: report,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to fetch report",
      });
    }
  },
};

// ============================================================================
// EXAMPLE 5: Admin Routes - Model Metrics
// ============================================================================

const adminController = {
  /**
   * Get model statistics
   * Usage: GET /api/admin/model/stats
   */
  async getModelStats(req, res) {
    try {
      const stats = await aiService.getValidDiseases();

      if (!stats.success) {
        return res.status(500).json({
          success: false,
          error: stats.error,
        });
      }

      res.json({
        success: true,
        data: {
          totalDiseases: stats.total,
          diseases: stats.diseases,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to fetch model stats",
      });
    }
  },

  /**
   * Get available symptoms
   * Usage: GET /api/admin/model/symptoms
   */
  async getAvailableSymptoms(req, res) {
    try {
      const symptoms = await aiService.getValidSymptoms();

      if (!symptoms.success) {
        return res.status(500).json({
          success: false,
          error: symptoms.error,
        });
      }

      res.json({
        success: true,
        data: {
          totalSymptoms: symptoms.total,
          symptoms: symptoms.symptoms,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to fetch symptoms",
      });
    }
  },
};

// ============================================================================
// EXAMPLE 6: Export Qualified Routes
// ============================================================================

// Create routes in your route files:
//
// routes/patientRoutes.js
const router = express.Router();
// router.post('/check-symptoms', patientController.checkSymptoms);
// router.post('/generate-report', patientController.generateReport);
//
// routes/doctorRoutes.js
// router.get('/patient/:id/reports', doctorController.getPatientReports);
// router.get('/reports/:reportId', doctorController.getReportDetails);
//
// routes/adminRoutes.js
// router.get('/model/stats', adminController.getModelStats);
// router.get('/model/symptoms', adminController.getAvailableSymptoms);

// ============================================================================
// EXAMPLE 7: Error Handling Wrapper
// ============================================================================

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Usage:
// router.post('/check-symptoms', asyncHandler(patientController.checkSymptoms));

// ============================================================================
// EXAMPLE 8: Integration Testing
// ============================================================================

const testIntegration = {
  async testSymptomPrediction() {
    console.log("🧪 Testing symptom prediction...");

    const result = await aiService.predictDisease([
      "chest_pain",
      "breathlessness",
      "anxiety",
    ]);

    if (result.success) {
      console.log("✅ Prediction successful:", result.data.disease);
    } else {
      console.error("❌ Prediction failed:", result.error);
    }
  },

  async testValidSymptoms() {
    console.log("🧪 Testing symptom list...");

    const result = await aiService.getValidSymptoms();

    if (result.success) {
      console.log(`✅ Got ${result.total} symptoms`);
    } else {
      console.error("❌ Failed to get symptoms:", result.error);
    }
  },

  async testServiceHealth() {
    console.log("🧪 Testing AI service health...");

    const isHealthy = await aiService.healthCheck();

    if (isHealthy) {
      console.log("✅ AI Service is healthy");
    } else {
      console.error("❌ AI Service is down");
    }
  },
};

// Run tests
// testIntegration.testServiceHealth();
// testIntegration.testValidSymptoms();
// testIntegration.testSymptomPrediction();

module.exports = {
  patientController,
  reportController,
  doctorController,
  adminController,
  testIntegration,
};
