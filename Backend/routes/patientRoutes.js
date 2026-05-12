const router = require("express").Router();
const Patient = require("../models/Patient");
const { auth, authorize } = require("../middleware/auth");
const aiReportService = require("../services/aiReportService");
const User = require("../models/user");

// ➕ ADD PATIENT
router.post(
  "/add-patient",
  auth,
  authorize("OPERATOR", "ADMIN"),
  async (req, res) => {
    try {
      const {
        name,
        age,
        gender,
        photo,
        symptoms,
        voiceNotes,
        duration,
        severity,
        phone,
        village,
        assignedDoctor,
      } = req.body;

      if (!name || !age || !gender) {
        return res
          .status(400)
          .json({ error: "Missing required patient fields" });
      }

      const exisitngpatient = await Patient.findOne({
        name: { $regex: name, $options: "i" },
        age,
        gender,
        createdBy: req.user.id,
      });
      if (exisitngpatient) {
        return res.status(400).json({
          success: true,
          message: "Patient already exists",
          patient: exisitngpatient,
        });
      }

      const patient = await Patient.create({
        name,
        age,
        gender,
        photo,
        phone,
        village,
        symptoms,
        duration,
        severity,
        voiceNotes,
        assignedDoctor: assignedDoctor || null,
        createdBy: req.user.id,
        status: assignedDoctor ? "IN_PROGRESS" : "NEW",
      });

      res.status(201).json({
        success: true,
        message: "Patient created successfully",
        patient,
      });
    } catch (err) {
      console.error("ADD PATIENT ERROR:", err);
      res.status(500).json({
        success: false,
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? err.message : undefined,
      });
    }
  },
);

// ASSIGN DOCTOR TO PATIENT
router.put(
  "/assign-doctor/:id",
  auth,
  authorize("OPERATOR", "ADMIN"),
  async (req, res) => {
    try {
      const { doctorId } = req.body;
      if (!doctorId) {
        return res.status(400).json({ error: "doctorId is required" });
      }

      const patient = await Patient.findById(req.params.id);
      if (!patient) return res.status(404).json({ error: "Patient not found" });

      if (
        patient.createdBy.toString() !== req.user.id &&
        req.user.role !== "ADMIN"
      ) {
        return res.status(403).json({ error: "Not allowed" });
      }

      patient.assignedDoctor = doctorId;
      patient.status = "IN_PROGRESS";
      await patient.save();

      res.json({ success: true, message: "Doctor assigned", patient });
    } catch (err) {
      console.error("ASSIGN DOCTOR ERROR:", err);
      res.status(500).json({ error: "Server error" });
    }
  },
);

router.get("/search", auth, authorize("OPERATOR"), async (req, res) => {
  try {
    const { name } = req.query;
    const patient = await Patient.findOne({
      name: { $regex: name, $options: "i" },
      createdBy: req.user.id,
    });

    if (!patient) {
      return res.json({ exists: false });
    }

    res.json({ exists: true, patient });
  } catch (err) {
    console.error("PATIENT SEARCH ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    let patients;

    if (req.user.role === "ADMIN") {
      patients = await Patient.find().populate("createdBy assignedDoctor");
    } else if (req.user.role === "OPERATOR") {
      patients = await Patient.find({ createdBy: req.user.id }).populate(
        "assignedDoctor",
      );
    } else {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json({ success: true, patients });
  } catch (err) {
    console.error("PATIENT LIST ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// 📥 GET MY PATIENTS (Operator)
router.get("/my", auth, authorize("OPERATOR"), async (req, res) => {
  try {
    const patients = await Patient.find({ createdBy: req.user.id }).populate(
      "assignedDoctor",
    );
    res.json({ success: true, patients });
  } catch (err) {
    console.error("PATIENT MY ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// 🔍 GET SINGLE PATIENT (Operator)
router.get("/doctors", auth, authorize("OPERATOR"), async (req, res) => {
  try {
    const doctors = await User.find({ role: "DOCTOR" }).select(
      "name email role profilePic",
    );
    res.json({ success: true, doctors });
  } catch (err) {
    console.error("GET DOCTORS ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Single patient route must come AFTER doctors route
router.get("/:id", auth, authorize("OPERATOR"), async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate(
      "assignedDoctor",
    );
    if (!patient) return res.status(404).json({ error: "Not found" });

    // Safe check for req.user
    if (!req.user || patient.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: "Not allowed" });
    }

    const isCreator = req.user.id === patient.createdBy?.toString();
    const isAssignedDoctor =
      req.user.id === patient.assignedDoctor?._id?.toString();
    const isAdmin = req.user.role === "ADMIN";

    if (!isCreator && !isAssignedDoctor && !isAdmin) {
      return res.status(403).json({
        error: "Not allowed - You don't have permission to view this patient",
      });
    }
    res.json({ success: true, patient });
  } catch (err) {
    console.error("PATIENT GET ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/add-visit/:id", auth, authorize("OPERATOR"), async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ error: "Not found" });
    if (patient.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: "Not allowed" });
    }

    const { symptoms, vitals } = req.body;
    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return res.status(400).json({ error: "Symptoms are required" });
    }
    if (
      !vitals ||
      typeof vitals !== "object" ||
      Object.keys(vitals).length === 0
    ) {
      return res.status(400).json({ error: "Vitals are required" });
    }

    const reportResult = await aiReportService.generatePatientReport(
      patient,
      symptoms,
      vitals,
    );

    console.log("📊 AI Report Result:", {
      success: reportResult.success,
      stage: reportResult.stage,
      error: reportResult.error,
      hasMLPrediction: !!reportResult.mlPrediction,
      hasLLMReport: !!reportResult.llmReport,
      hasValidation: !!reportResult.validation,
    });

    if (!reportResult.success) {
      const statusCode = reportResult.stage === "ml-prediction" ? 400 : 502;
      return res.status(statusCode).json({
        success: false,
        stage: reportResult.stage || "unknown",
        error: reportResult.error,
        details: reportResult.details || undefined,
      });
    }

    const { mlPrediction, llmReport, visitRecord, validation } = reportResult;
    console.log("🤖 LLM Report Details:", {
      riskLevel: llmReport.riskLevel,
      confidence: llmReport.confidence,
      emergency: llmReport.emergency,
      doctorRequired: llmReport.doctorRequired,
      medicines: llmReport.medicines?.length || 0,
      diet: llmReport.diet?.length || 0,
      advice: llmReport.advice?.length || 0,
      followUpQuestions: llmReport.followUpQuestions?.length || 0,
    });

    if (validation) {
      console.log("🛡️ Validation Status:", {
        valid: validation.valid,
        confidence: validation.confidence,
        reason: validation.reason,
      });
    }

    console.log("📝 Visit Record being saved:", {
      disease: visitRecord.aiAnalysis.disease,
      riskLevel: visitRecord.aiAnalysis.riskLevel,
      confidence: visitRecord.aiAnalysis.confidence,
      medicines: visitRecord.recommendations.medicines.length,
      diet: visitRecord.recommendations.diet.length,
      advice: visitRecord.recommendations.advice.length,
      emergency: visitRecord.recommendations.emergency,
      doctorRequired: visitRecord.recommendations.doctorRequired,
    });

    patient.history.push(visitRecord);
    patient.vitals = vitals;
    patient.symptoms = symptoms;
    patient.aiAnalysis = visitRecord.aiAnalysis;
    patient.recommendations = visitRecord.recommendations;

    if (llmReport.emergency) {
      patient.isEmergency = true;
      patient.status = "IN_PROGRESS";
    } else if (llmReport.doctorRequired) {
      patient.isDoctorRequired = true;
      patient.status = "IN_PROGRESS";
    }

    await patient.save();

    // ✅ Enhanced response with validation and structured data
    res.json({
      success: true,
      message: "Visit added and AI report generated",
      patient,
      report: {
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
          validationStatus: validation,
          symptoms,
          vitals,
        },
      },
      llmReport,
      mlPrediction,
    });
  } catch (err) {
    console.error("❌ ADD VISIT ERROR:", err.message);
    console.error("📋 Error Details:", {
      name: err.name,
      path: err.path,
      kind: err.kind,
      value: err.value,
      errors: err.errors ? Object.keys(err.errors) : undefined,
    });
    res.status(500).json({
      error: "Server error",
      details: err.message,
    });
  }
});

router.get("/doctors", auth, authorize("OPERATOR"), async (req, res) => {
  try {
    const doctors = await User.find({ role: "DOCTOR" }).select(
      "name email role profilePic",
    );
    res.json({ success: true, doctors });
  } catch (err) {
    console.error("GET DOCTORS ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
