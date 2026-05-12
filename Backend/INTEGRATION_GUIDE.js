/**
 * INTEGRATION GUIDE: Python ML + Node.js Backend + LLM
 *
 * This file demonstrates how to use the AI integration in your Node.js backend
 */

// ============================================================================
// 1. INSTALLATION & SETUP
// ============================================================================

/*
Step 1: Install dependencies
npm install axios dotenv

Step 2: Create .env file in Backend root:
AI_SERVICE_URL=http://localhost:5000
AI_API_KEY=gramayu_backend_secret_2026
LLM_API_URL=https://api.sarvam.ai/generate
LLM_API_KEY=your_sarvam_api_key_here

Step 3: Ensure Python ML service is running:
cd AI-Service
python app.py

Step 4: Start Node.js backend:
npm start
*/

// ============================================================================
// 2. API ENDPOINTS
// ============================================================================

/*
All endpoints at: http://localhost:3000/api/ai

GET /health
- Check if AI service is available
- Response: { success: true, message: "AI Service is healthy" }

GET /symptoms
- Get all valid symptoms the model recognizes
- Response: { success: true, total: 131, symptoms: [...] }

GET /diseases
- Get all 41 diseases the model can predict
- Response: { success: true, total: 41, diseases: [...] }

POST /predict
- Predict disease from symptoms
- Body: { symptoms: ["chest_pain", "breathlessness", "anxiety"] }
- Response:
  {
    success: true,
    data: {
      disease: "Heart attack",
      description: "The death of heart muscle...",
      precautions: ["call ambulance", "chew aspirin", "keep calm"],
      severity: 7,
      symptoms_used: ["chest_pain", "breathlessness", "anxiety"]
    }
  }

POST /patient-report
- Get ML prediction + LLM-generated comprehensive report
- Body:
  {
    patientName: "John Doe",
    age: 45,
    gender: "Male",
    symptoms: ["chest_pain", "breathlessness"],
    medicalHistory: ["diabetes", "hypertension"]
  }
- Response:
  {
    success: true,
    data: {
      mlPrediction: { ... },
      llmReport: {
        riskLevel: "HIGH",
        followUpQuestions: [...],
        medicines: [...],
        diet: [...],
        advice: [...],
        emergency: true,
        doctorRequired: true,
        explanation: "..."
      }
    }
  }
*/

// ============================================================================
// 3. USAGE IN YOUR APPLICATION
// ============================================================================

// Example: Get prediction in a patient visit handler
const express = require("express");
const axios = require("axios");

const patientVisitController = {
  // Simple disease prediction
  async analyzeSymptomsSimple(req, res) {
    try {
      const { symptoms } = req.body;

      const response = await axios.post(
        "http://localhost:3000/api/ai/predict",
        {
          symptoms,
        },
      );

      res.json(response.data);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },

  // Generate full patient report
  async generateFullReport(req, res) {
    try {
      const { patientId, symptoms } = req.body;

      // Get patient details from database
      const patient = await Patient.findById(patientId);

      // Call AI service for full report
      const response = await axios.post(
        "http://localhost:3000/api/ai/patient-report",
        {
          patientName: patient.name,
          age: patient.age,
          gender: patient.gender,
          symptoms: symptoms,
          medicalHistory: patient.medicalHistory || [],
        },
      );

      if (response.data.success) {
        // Save report to database
        const report = new PatientReport({
          patient: patientId,
          date: new Date(),
          symptoms: symptoms,
          mlPrediction: response.data.data.mlPrediction,
          llmReport: response.data.data.llmReport,
          status: response.data.data.llmReport.riskLevel,
        });

        await report.save();

        // Send alert if emergency
        if (response.data.data.llmReport.emergency) {
          await sendEmergencyAlert(patient, response.data.data.llmReport);
        }

        res.json({
          success: true,
          report: report,
        });
      } else {
        res.status(400).json(response.data);
      }
    } catch (error) {
      console.error("Report generation error:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },
};

// ============================================================================
// 4. ERROR HANDLING EDGE CASES
// ============================================================================

const errorHandlingExamples = {
  // AI Service Down
  async handleAIServiceDown() {
    try {
      const response = await axios.get("http://localhost:3000/api/ai/health", {
        timeout: 5000,
      });
    } catch (error) {
      if (error.code === "ECONNREFUSED") {
        console.error("❌ AI Service is not running!");
        console.error("Start it with: cd AI-Service && python app.py");

        // Fallback: Return cached predictions or notify doctor
        return {
          success: false,
          error: "AI Service temporarily unavailable",
          fallback: true,
        };
      }
    }
  },

  // Invalid Symptoms
  async handleInvalidSymptoms() {
    const invalidSymptoms = ["fever", "cough"]; // Not in training data

    const response = await axios.post("http://localhost:3000/api/ai/predict", {
      symptoms: invalidSymptoms,
    });

    if (!response.data.success && response.data.data.invalid_symptoms) {
      console.error("Invalid symptoms:", response.data.data.invalid_symptoms);
      console.error(
        "Valid symptoms samples:",
        response.data.data.sample_valid_symptoms,
      );

      // Show user which symptoms are valid
      return response.data;
    }
  },

  // Timeout Handling
  async handleTimeout() {
    try {
      const response = await axios.post(
        "http://localhost:3000/api/ai/predict",
        { symptoms: ["chest_pain"] },
        { timeout: 10000 }, // 10 second timeout
      );
    } catch (error) {
      if (error.code === "ETIMEDOUT") {
        console.error("Request timed out - AI service is slow");
        // Retry or show loading state
      }
    }
  },

  // LLM Service Down
  async handleLLMDown() {
    // /patient-report will fail if LLM is down
    // Fallback: Return only ML prediction without LLM insights
    const fallbackResponse = {
      success: true,
      data: {
        mlPrediction: {
          /* ML data */
        },
        llmReport: null,
        note: "LLM report unavailable - showing ML prediction only",
      },
    };
    return fallbackResponse;
  },
};

// ============================================================================
// 5. VERIFICATION: Model Training Statistics
// ============================================================================

/*
✅ MODEL TRAINING VERIFICATION:
- Total Training Records: 4920
- Unique Diseases: 41
- Total Unique Symptoms: 131
- Least Used Symptoms: foul_smell_of_urine (102 times), shivering (108 times)

✅ ML RESPONSE QUALITY:
The ML service provides sufficient data for comprehensive reports:
- Disease prediction with confidence
- Medical description
- Specific precautions  
- Severity rating (0-10 scale, 7 shown for "Heart attack")
- Symptom mapping

✅ READY FOR LLM INTEGRATION:
The ML response can be used to generate:
- Follow-up questions (5-6 as needed)
- Medicine recommendations for Indian context
- Diet suggestions for Indian cuisine/culture
- Health advice personalized to severity
- Emergency alerts when severity >= 7
- Doctor consultation requirements when severity >= 6
*/

// ============================================================================
// 6. TESTING: cURL EXAMPLES
// ============================================================================

/*
# Test 1: Get symptoms
curl -X GET http://localhost:3000/api/ai/symptoms

# Test 2: Simple prediction
curl -X POST http://localhost:3000/api/ai/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms":["chest_pain","breathlessness","anxiety"]}'

# Test 3: Full patient report
curl -X POST http://localhost:3000/api/ai/patient-report \
  -H "Content-Type: application/json" \
  -d '{
    "patientName": "Rajesh Kumar",
    "age": 45,
    "gender": "Male",
    "symptoms": ["chest_pain", "breathlessness", "anxiety"],
    "medicalHistory": ["diabetes"]
  }'

# Test 4: Check AI health
curl -X GET http://localhost:3000/api/ai/health
*/

module.exports = {
  patientVisitController,
  errorHandlingExamples,
};
