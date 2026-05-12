/**
 * AI Routes
 * Integration endpoints for ML predictions and patient reports
 */

const express = require("express");
const router = express.Router();
const aiMiddleware = require("../middleware/aiMiddleware");
const { auth, authorize } = require("../middleware/auth");

// Health check endpoint
router.get("/health", aiMiddleware.checkAIServiceHealth, (req, res) => {
  res.json({ success: true, message: "AI Service is healthy" });
});

// Get valid symptoms
router.get("/symptoms", aiMiddleware.getSymptoms);

// Get valid diseases
router.get("/diseases", aiMiddleware.getDiseases);

// Predict disease from symptoms
router.post(
  "/predict",
  aiMiddleware.checkAIServiceHealth,
  aiMiddleware.predictDisease,
);

// Generate comprehensive patient report (ML + LLM)
router.post(
  "/patient-report",
  auth,
  authorize("DOCTOR", "OPERATOR", "ADMIN"),
  aiMiddleware.checkAIServiceHealth,
  aiMiddleware.generatePatientReport,
);

// Get patient's complete medical history
router.get(
  "/patient/:patientId/history",
  auth,
  authorize("DOCTOR", "OPERATOR", "ADMIN"),
  aiMiddleware.getPatientHistory,
);

// Get specific visit record
router.get(
  "/patient/:patientId/visit/:visitIndex",
  auth,
  authorize("DOCTOR", "OPERATOR", "ADMIN"),
  aiMiddleware.getVisitRecord,
);

module.exports = router;
