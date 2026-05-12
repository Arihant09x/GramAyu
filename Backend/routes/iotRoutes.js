const router = require("express").Router();
const iotAuth = require("../middleware/iotAuth");
const Patient = require("../models/Patient");
const aiService = require("../services/aiService");
const aiReportService = require("../services/aiReportService");
const Device = require("../models/Device");
const MonitoringSession = require("../models/MonitoringSession");
const vitalsCache = require("../services/vitalsCache");
// Vitals validation ranges
const VITALS_RANGES = {
  temperature: { min: 32, max: 42, unit: "°C" },
  spo2: { min: 50, max: 100, unit: "%" },
  heartRate: { min: 30, max: 220, unit: "bpm" },
  bp: { pattern: /^\d{2,3}\/\d{2,3}$/ },
  glucose: { min: 30, max: 500, unit: "mg/dL" },
};

/**
 * POST /api/iot/vitals
 * Receive vitals from IoT device
 *
 * POST /api/iot/vitals
 * Receive vitals from IoT device - STORE IN CACHE only
 */
router.post("/vitals", iotAuth, async (req, res) => {
  try {
    const { temperature, spo2, heartRate, bp, glucose, timestamp, humidity } =
      req.body;
    const deviceId = req.headers["x-device-id"];

    console.log("[IOT] ===== VITALS RECEIVED =====");
    console.log(`[IOT] Device: ${deviceId}`);
    console.log(`[IOT] Temp: ${temperature}, HR: ${heartRate}, SpO2: ${spo2}`);

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: "deviceId is required",
      });
    }

    // Check/Register device
    let device = await Device.findOne({ deviceId });
    if (!device) {
      device = new Device({ deviceId, status: "active", lastSeen: new Date() });
      await device.save();
      console.log(`[IOT] Device registered: ${deviceId}`);
    }

    device.lastSeen = new Date();
    await device.save();

    // Check monitoring status
    if (!device.isMonitoring) {
      console.log(`[IOT] Device not monitoring - ignoring vitals`);
      return res.status(200).json({
        success: true,
        message: "Vitals received but no active monitoring session",
        monitoringActive: false,
      });
    }

    // Verify active session
    const monitoringSession = await MonitoringSession.findOne({
      sessionId: device.currentSessionId,
      status: "active",
    });

    if (!monitoringSession) {
      device.isMonitoring = false;
      device.currentPatientId = null;
      device.currentSessionId = null;
      await device.save();
      return res.status(403).json({
        success: false,
        error: "Invalid or expired monitoring session",
      });
    }

    const patientId = monitoringSession.patientId.toString();
    console.log(`[IOT] Patient ID: ${patientId}`);

    // Prepare vitals data for cache
    const vitalsData = {
      temperature: temperature || 0,
      humidity: humidity || 0,
      heartRate: heartRate || 0,
      spo2: spo2 || 0,
      bp: bp || null,
      glucose: glucose || null,
      timestamp: timestamp || Date.now(),
    };

    // STORE IN CACHE
    vitalsCache.set(patientId, vitalsData);
    console.log(`[IOT] ✅ Vitals stored in CACHE for patient ${patientId}`);

    // Update session stats
    monitoringSession.vitalsCount += 1;
    await monitoringSession.save();

    res.status(200).json({
      success: true,
      message: "Vitals received and cached",
      data: { patientId, deviceId, vitals: vitalsData, cached: true },
    });
  } catch (err) {
    console.error("[IOT] ERROR:", err);
    res.status(500).json({
      success: false,
      error: "Failed to process vitals",
    });
  }
});

/**
 * GET /api/iot/vitals/:patientId
 * Retrieve latest vitals from cache (real-time)
 */
router.get("/vitals/:patientId", iotAuth, async (req, res) => {
  try {
    const { patientId } = req.params;
    console.log(`[GET VITALS] Request for patient: ${patientId}`);

    // Get from cache
    const cachedVitals = vitalsCache.get(patientId);

    if (cachedVitals) {
      console.log(`[GET VITALS] ✅ Returning CACHED vitals for ${patientId}`);
      console.log(
        `[GET VITALS] Data: Temp=${cachedVitals.temperature}, HR=${cachedVitals.heartRate}, SpO2=${cachedVitals.spo2}`,
      );

      return res.json({
        success: true,
        data: {
          patientId,
          currentVitals: {
            temperature: cachedVitals.temperature || 0,
            heartRate: cachedVitals.heartRate || 0,
            spo2: cachedVitals.spo2 || 0,
            bp: cachedVitals.bp || "0/0",
            glucose: cachedVitals.glucose || 0,
            humidity: cachedVitals.humidity || 0,
          },
          lastUpdate: new Date(cachedVitals._timestamp),
          source: "cache",
          isRealTime: true,
        },
      });
    }

    // No cache - try to get from database (previous sessions)
    console.log(
      `[GET VITALS] No cache found, checking database for ${patientId}`,
    );
    const patient = await Patient.findById(patientId);

    if (patient && patient.vitals && Object.keys(patient.vitals).length > 0) {
      console.log(`[GET VITALS] Returning DB vitals for ${patientId}`);
      return res.json({
        success: true,
        data: {
          patientId,
          currentVitals: patient.vitals,
          lastUpdate: patient.updatedAt,
          source: "database",
          isRealTime: false,
        },
      });
    }

    // No vitals at all
    console.log(`[GET VITALS] No vitals found for ${patientId}`);
    res.json({
      success: true,
      data: {
        patientId,
        currentVitals: {},
        lastUpdate: null,
        message: "No vitals available yet. Waiting for device data...",
      },
    });
  } catch (err) {
    console.error("[GET VITALS] ERROR:", err);
    res.status(500).json({
      success: false,
      error: "Failed to retrieve vitals",
    });
  }
});

// Add debug endpoint to check cache status
router.get("/debug/cache", iotAuth, (req, res) => {
  res.json({
    success: true,
    cache: {
      size: vitalsCache.keys().length,
      patients: vitalsCache.keys(),
    },
  });
});

/**
 * POST /api/iot/register
 * Device registration endpoint
 */
router.post("/register", iotAuth, async (req, res) => {
  try {
    const { deviceId, firmwareVersion, deviceType } = req.body;

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: "deviceId is required",
      });
    }

    let device = await Device.findOne({ deviceId });

    if (device) {
      device.lastSeen = new Date();
      device.firmwareVersion = firmwareVersion || device.firmwareVersion;
      device.status = "active";
      await device.save();

      return res.json({
        success: true,
        message: "Device re-registered",
        device: {
          deviceId: device.deviceId,
          isMonitoring: device.isMonitoring,
          currentPatientId: device.currentPatientId,
        },
      });
    }

    device = new Device({
      deviceId,
      firmwareVersion: firmwareVersion || "5.0",
      deviceType: deviceType || "ESP32",
      lastSeen: new Date(),
    });

    await device.save();

    res.status(201).json({
      success: true,
      message: "Device registered successfully",
      device: {
        deviceId: device.deviceId,
        isMonitoring: device.isMonitoring,
      },
    });
  } catch (error) {
    console.error("Device registration error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/iot/status
 * Get device status for ESP32 polling
 */
router.get("/status", iotAuth, async (req, res) => {
  try {
    const { deviceId } = req.query;

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: "deviceId required",
      });
    }

    let device = await Device.findOne({ deviceId });

    if (!device) {
      device = new Device({
        deviceId,
        lastSeen: new Date(),
      });
      await device.save();
    }

    device.lastSeen = new Date();
    await device.save();

    let patientInfo = null;
    if (device.isMonitoring && device.currentPatientId) {
      const patient = await Patient.findById(device.currentPatientId).select(
        "name age _id",
      );
      if (patient) {
        patientInfo = {
          id: patient._id,
          name: patient.name,
          age: patient.age,
        };
      }
    }

    res.json({
      success: true,
      isMonitoring: device.isMonitoring,
      patientId: device.currentPatientId,
      sessionId: device.currentSessionId,
      patientInfo,
      deviceStatus: device.status,
    });
  } catch (error) {
    console.error("Device status error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/iot/reset-device
 * Reset device state (for testing/cleanup)
 */
router.post("/reset-device", iotAuth, async (req, res) => {
  try {
    const { deviceId } = req.body;

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: "deviceId required",
      });
    }

    const device = await Device.findOne({ deviceId });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: "Device not found",
      });
    }

    // End any active monitoring session
    if (device.currentSessionId) {
      await MonitoringSession.updateOne(
        { sessionId: device.currentSessionId, status: "active" },
        { $set: { status: "stopped", endTime: new Date() } },
      );
    }

    // Reset device state
    device.isMonitoring = false;
    device.currentPatientId = null;
    device.currentSessionId = null;
    device.lastSeen = new Date();
    await device.save();

    res.json({
      success: true,
      message: "Device reset successfully",
      device: {
        deviceId: device.deviceId,
        isMonitoring: false,
      },
    });
  } catch (error) {
    console.error("Reset device error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/iot/vitals/:patientId
 * Retrieve latest vitals for a patient
 */

/**
 * POST /api/iot/health
 * Device health check
 */
router.post("/health", iotAuth, (req, res) => {
  res.json({
    success: true,
    message: "IoT service is healthy",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
