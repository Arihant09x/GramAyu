const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    // BASIC INFO
    name: { type: String, required: true },
    age: { type: Number, min: 0, max: 120 },
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"] },

    photo: {
      type: String,
      required: true,
      default: "https://cdn-icons-png.flaticon.com/512/149/149071.png",
    },

    phone: String,
    village: String,

    // SYMPTOMS
    symptoms: {
      type: [String],
      validate: [(arr) => arr.length > 0, "Symptoms required"],
    },

    duration: String, // "2 days"
    severity: String, // mild/moderate/severe

    voiceNotes: String,

    // VITALS (REAL DEVICE DATA)
    vitals: {
      temperature: { type: Number, min: 30, max: 45 },
      spo2: { type: Number, min: 0, max: 100 },
      heartRate: { type: Number, min: 20, max: 200 },
      bp: String,
      glucose: Number,
    },

    // AI OUTPUT
    aiAnalysis: {
      disease: String,
      confidence: Number,
      riskScore: Number,
      riskLevel: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH"],
      },
      explanation: String,
    },

    recommendations: {
      medicines: [String],
      advice: [String],
      diet: [String],
      followUpDays: Number,
    },

    //Doctor Notes
    doctorNotes: String,

    // SYSTEM FLAGS
    isEmergency: { type: Boolean, default: false },
    isDoctorRequired: { type: Boolean, default: false },

    history: [
      {
        visitDate: { type: Date, default: Date.now },

        symptoms: [String],
        vitals: {
          temperature: Number,
          spo2: Number,
          heartRate: Number,
          bp: String,
          glucose: Number,
        },

        aiAnalysis: Object,
        recommendations: Object,
      },
    ],

    currentMonitoringSession: {
      type: String,
      default: null,
    },

    // RELATIONS
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    assignedDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    status: {
      type: String,
      enum: ["NEW", "IN_PROGRESS", "RESOLVED"],
      default: "NEW",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Patient", patientSchema);
