const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
require("dotenv").config();

const patientRoutes = require("./routes/patientRoutes");
const authRoutes = require("./routes/authroutes");
const adminRoutes = require("./routes/adminRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const aiRoutes = require("./routes/aiRoutes");
const iotRoutes = require("./routes/iotRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const monitoringRoutes = require("./routes/monitoringRoutes");
const voiceRoutes = require("./routes/voiceRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const app = express();

connectDB();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/patient", patientRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/iot", iotRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/meeting", meetingRoutes);
// Health check
app.get("/health", (req, res) => {
  res.json({ success: true, message: "Backend server is healthy" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    success: false,
    error:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Backend server running on port ${PORT}`);
  console.log(
    `📌 AI Service URL: ${process.env.AI_SERVICE_URL || "http://localhost:5000"}`,
  );
});
