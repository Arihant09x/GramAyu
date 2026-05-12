const router = require("express").Router();
const { auth } = require("../middleware/auth"); // Changed from "./middleware/auth" to "../middleware/auth"
const Device = require("../models/Device");
const Patient = require("../models/Patient");
const MonitoringSession = require("../models/MonitoringSession");
const vitalsCache = require("../services/vitalsCache");
// All routes require authentication
router.use(auth);

/**
 * POST /api/monitoring/start
 * Start monitoring for a patient
 */
router.post("/start", async (req, res) => {
  try {
    const { patientId, deviceId } = req.body;
    const operatorId = req.user.id;

    console.log("[MONITORING] Start request:", { patientId, deviceId });

    // Validate patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Find device
    let device = await Device.findOne({ deviceId });
    if (!device) {
      device = new Device({
        deviceId,
        status: "active",
      });
      await device.save();
    }

    // Check if device is monitoring - but verify if patient still exists
    if (device.isMonitoring && device.currentPatientId) {
      // Check if the patient still exists
      const existingPatient = await Patient.findById(device.currentPatientId);

      if (!existingPatient) {
        // Patient was deleted - clean up device state
        console.log(
          "[MONITORING] Orphaned monitoring detected, cleaning up...",
        );

        if (device.currentSessionId) {
          await MonitoringSession.updateOne(
            { sessionId: device.currentSessionId },
            { $set: { status: "error", endTime: new Date() } },
          );
        }

        device.isMonitoring = false;
        device.currentPatientId = null;
        device.currentSessionId = null;
        await device.save();

        // Continue with new monitoring
      } else {
        // Valid patient exists, reject
        return res.status(400).json({
          success: false,
          error: "Device is already monitoring another patient",
          currentPatientId: device.currentPatientId,
        });
      }
    }

    // Check if patient already has active session
    if (patient.currentMonitoringSession) {
      const existingSession = await MonitoringSession.findOne({
        sessionId: patient.currentMonitoringSession,
        status: "active",
      });

      if (existingSession) {
        // End the old session
        existingSession.status = "stopped";
        existingSession.endTime = new Date();
        await existingSession.save();

        // Clear from patient
        patient.currentMonitoringSession = null;
        await patient.save();
      }
    }

    // Create new monitoring session
    const session = new MonitoringSession({
      deviceId: device._id,
      patientId,
      operatorId,
      startTime: new Date(),
      status: "active",
    });

    await session.save();

    // Update device
    device.isMonitoring = true;
    device.currentPatientId = patientId;
    device.currentSessionId = session.sessionId;
    device.lastSeen = new Date();
    await device.save();

    // Update patient
    patient.currentMonitoringSession = session.sessionId;
    await patient.save();

    res.json({
      success: true,
      message: "Monitoring started successfully",
      sessionId: session.sessionId,
      session: {
        id: session._id,
        sessionId: session.sessionId,
        startTime: session.startTime,
      },
      device: {
        deviceId: device.deviceId,
        isMonitoring: true,
      },
      patient: {
        id: patient._id,
        name: patient.name,
      },
    });
  } catch (error) {
    console.error("[MONITORING] Start error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/monitoring/stop
 * Stop monitoring for a patient
 */
router.post("/stop", async (req, res) => {
  try {
    const { deviceId, patientId } = req.body;
    const operatorId = req.user.id;

    const device = await Device.findOne({ deviceId });
    if (!device) {
      return res.status(404).json({
        success: false,
        error: "Device not found",
      });
    }

    if (!device.isMonitoring) {
      return res.status(400).json({
        success: false,
        error: "Device is not currently monitoring",
      });
    }
    // Find active session – optionally filter by patientId
    let sessionQuery = { sessionId: device.currentSessionId, status: "active" };
    if (patientId) {
      sessionQuery = { ...sessionQuery, patientId };
    }

    // Find active session
    const session = await MonitoringSession.findOne({
      sessionId: device.currentSessionId,
      status: "active",
    });

    if (session) {
      session.endTime = new Date();
      session.status = "completed";
      await session.save();

      // Update patient
      await Patient.findByIdAndUpdate(session.patientId, {
        currentMonitoringSession: null,
      });
    }

    // Update device
    device.isMonitoring = false;
    device.currentPatientId = null;
    device.currentSessionId = null;
    await device.save();

    res.json({
      success: true,
      message: "Monitoring stopped successfully",
      session: session
        ? {
            id: session._id,
            startTime: session.startTime,
            endTime: session.endTime,
            vitalsCount: session.vitalsCount,
            alertsTriggered: session.alertsTriggered,
          }
        : null,
    });
  } catch (error) {
    console.error("Stop monitoring error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/monitoring/active-sessions
 * Get all active monitoring sessions
 */
router.get("/active-sessions", async (req, res) => {
  try {
    const sessions = await MonitoringSession.find({ status: "active" })
      .populate("patientId", "name age phone")
      .populate("deviceId", "deviceId")
      .sort({ startTime: -1 });

    res.json({
      success: true,
      sessions: sessions.map((s) => ({
        sessionId: s.sessionId,
        deviceId: s.deviceId?.deviceId,
        patientId: s.patientId?._id,
        patientName: s.patientId?.name,
        patientAge: s.patientId?.age,
        startTime: s.startTime,
        vitalsCount: s.vitalsCount,
        alertsTriggered: s.alertsTriggered,
      })),
    });
  } catch (error) {
    console.error("Get active sessions error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/monitoring/session/:sessionId/vitals
 * Get all vitals from a monitoring session
 */
router.get("/session/:sessionId/vitals", async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await MonitoringSession.findOne({ sessionId })
      .populate("patientId", "name age gender")
      .populate("operatorId", "name email");

    if (!session) {
      return res.status(404).json({
        success: false,
        error: "Session not found",
      });
    }

    const patient = await Patient.findById(session.patientId);

    // Extract vitals from patient history that belong to this session
    // Assuming timestamps match, we need to associate history entries
    const sessionVitals = (patient.history || [])
      .filter((entry) => {
        // Match entries after session start and before session end
        const entryDate = new Date(entry.visitDate);
        const sessionStart = new Date(session.startTime);
        const sessionEnd = session.endTime
          ? new Date(session.endTime)
          : new Date();
        return entryDate >= sessionStart && entryDate <= sessionEnd;
      })
      .map((entry) => ({
        timestamp: entry.visitDate,
        vitals: entry.vitals,
        isCritical: entry.isCritical || false,
      }));

    res.json({
      success: true,
      session: {
        sessionId: session.sessionId,
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
        vitalsCount: session.vitalsCount,
        alertsTriggered: session.alertsTriggered,
      },
      patient: session.patientId,
      operator: session.operatorId,
      vitals: sessionVitals,
    });
  } catch (error) {
    console.error("Get session vitals error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

router.post("/finalize-vitals", async (req, res) => {
  try {
    const { patientId, sessionId, vitals } = req.body;
    const operatorId = req.user.id;

    console.log("[FINALIZE] Storing final vitals for patient:", patientId);
    console.log("[FINALIZE] Vitals data:", vitals);

    // Validate vitals before processing
    if (!vitals) {
      return res.status(400).json({
        success: false,
        error: "No vitals data provided",
      });
    }

    // Find patient
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    // Find session
    const session = await MonitoringSession.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({
        success: false,
        error: "Session not found",
      });
    }

    // Prepare vitals for storage with proper defaults and validation
    const finalVitals = {
      temperature:
        vitals.temperature && vitals.temperature > 0
          ? vitals.temperature
          : null,
      heartRate:
        vitals.heartRate && vitals.heartRate >= 20 ? vitals.heartRate : null,
      spo2: vitals.spo2 && vitals.spo2 >= 50 ? vitals.spo2 : null,
      bp: vitals.bp && vitals.bp !== "0/0" ? vitals.bp : null,
      glucose: vitals.glucose && vitals.glucose > 0 ? vitals.glucose : null,
    };

    console.log("[FINALIZE] Processed vitals:", finalVitals);

    // Check if we have at least minimum vitals
    if (
      !finalVitals.temperature &&
      !finalVitals.heartRate &&
      !finalVitals.spo2
    ) {
      return res.status(400).json({
        success: false,
        error:
          "No valid vitals to save. Please wait for device data or use mock data.",
      });
    }

    // Create vital record for database
    const vitalRecord = {
      visitDate: new Date(),
      vitals: {
        temperature: finalVitals.temperature || 0,
        heartRate: finalVitals.heartRate || 0,
        spo2: finalVitals.spo2 || 0,
        bp: finalVitals.bp || null,
        glucose: finalVitals.glucose || null,
      },
      deviceId: req.headers["x-device-id"] || "ESP32_PATIENT_01",
      isCritical: false,
      sessionId: session._id,
      isFinalRecord: true,
    };

    // Store in database
    if (!patient.history) {
      patient.history = [];
    }
    patient.history.push(vitalRecord);

    // Also update the root vitals field (bypass validation by using direct update)
    patient.vitals = {
      temperature: finalVitals.temperature || 0,
      heartRate: finalVitals.heartRate || 0,
      spo2: finalVitals.spo2 || 0,
      bp: finalVitals.bp || null,
      glucose: finalVitals.glucose || null,
    };

    await patient.save();

    // Clear cache after storing
    const vitalsCache = require("../services/vitalsCache");
    vitalsCache.clear(patientId);

    console.log("[FINALIZE] Vitals stored permanently for patient:", patientId);

    res.json({
      success: true,
      message: "Vitals finalized and stored successfully",
      data: {
        patientId,
        vitals: vitalRecord.vitals,
        storedAt: vitalRecord.visitDate,
      },
    });
  } catch (error) {
    console.error("[FINALIZE] Error:", error);

    // Check if it's a validation error
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        error: `Validation failed: ${errors.join(", ")}`,
        details: errors,
      });
    }

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
