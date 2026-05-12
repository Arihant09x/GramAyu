/**
 * Meeting Routes - Manage doctor-patient teleconsultation meetings
 */
const router = require("express").Router();
const Meeting = require("../models/Meeting");
const Patient = require("../models/Patient");
const User = require("../models/user");
const { auth, authorize } = require("../middleware/auth");
const jitsiService = require("../services/jitsiService");

/**
 * POST /meeting/propose
 * Operator proposes a meeting for a patient
 * Body: { patientId, proposedDate }
 */
router.post(
  "/propose",
  auth,
  authorize("OPERATOR", "ADMIN"),
  async (req, res) => {
    try {
      const { patientId, proposedDate } = req.body;

      if (!patientId || !proposedDate) {
        return res.status(400).json({
          success: false,
          error: "patientId and proposedDate are required",
        });
      }

      // Verify patient exists
      const patient =
        await Patient.findById(patientId).populate("assignedDoctor");
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: "Patient not found",
        });
      }

      // Verify operator has access
      if (
        patient.createdBy.toString() !== req.user.id &&
        req.user.role !== "ADMIN"
      ) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to propose meeting for this patient",
        });
      }

      // Check if patient has assigned doctor
      if (!patient.assignedDoctor) {
        return res.status(400).json({
          success: false,
          error: "Patient must have an assigned doctor",
        });
      }

      // Validate proposed date is in the future
      const proposedTime = new Date(proposedDate);
      if (proposedTime <= new Date()) {
        return res.status(400).json({
          success: false,
          error: "Proposed date must be in the future",
        });
      }

      // Check if there's already a pending/scheduled meeting
      const existingMeeting = await Meeting.findOne({
        patient: patientId,
        doctor: patient.assignedDoctor._id,
        status: { $in: ["PENDING", "SCHEDULED", "RESCHEDULED"] },
      });

      if (existingMeeting) {
        return res.status(400).json({
          success: false,
          error: "A meeting request already exists for this patient and doctor",
        });
      }

      // Create new meeting
      const meeting = await Meeting.create({
        patient: patientId,
        doctor: patient.assignedDoctor._id,
        operator: req.user.id,
        proposedDate: proposedTime,
        status: "PENDING",
      });

      console.log(`[MEETING] New meeting proposed: ${meeting._id}`);

      res.status(201).json({
        success: true,
        message: "Meeting request sent to doctor",
        meeting,
      });
    } catch (error) {
      console.error("[MEETING] Propose error:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to propose meeting",
      });
    }
  },
);

/**
 * PUT /meeting/:id/accept
 * Doctor accepts meeting → creates Jitsi room
 */
router.put(
  "/meeting/:id/accept",
  auth,
  authorize("DOCTOR", "ADMIN"),
  async (req, res) => {
    try {
      const { id } = req.params;

      // Find meeting
      const meeting = await Meeting.findById(id).populate("patient doctor");
      if (!meeting) {
        return res.status(404).json({
          success: false,
          error: "Meeting not found",
        });
      }

      // Verify doctor access
      if (
        meeting.doctor._id.toString() !== req.user.id &&
        req.user.role !== "ADMIN"
      ) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to accept this meeting",
        });
      }

      // Check status
      if (meeting.status !== "PENDING") {
        return res.status(400).json({
          success: false,
          error: `Cannot accept meeting with status: ${meeting.status}`,
        });
      }

      // Generate Jitsi room
      const roomData = await jitsiService.createRoom(
        meeting.patient._id.toString(),
        meeting.doctor._id.toString(),
      );

      // Update meeting
      meeting.status = "SCHEDULED";
      meeting.finalDate = meeting.proposedDate; // Accept proposed date
      meeting.jitsiRoomId = roomData.roomId;
      meeting.jitsiUrl = roomData.jitsiUrl;
      meeting.acceptedAt = new Date();
      await meeting.save();

      console.log(
        `[MEETING] Meeting accepted: ${id}, Room: ${roomData.roomId}`,
      );

      res.json({
        success: true,
        message: "Meeting accepted. Jitsi room created.",
        meeting,
      });
    } catch (error) {
      console.error("[MEETING] Accept error:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to accept meeting",
      });
    }
  },
);

/**
 * PUT /meeting/:id/reschedule
 * Doctor reschedules meeting to new date
 * Body: { finalDate, reason }
 */
router.put(
  "/meeting/:id/reschedule",
  auth,
  authorize("DOCTOR", "ADMIN"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { finalDate, reason } = req.body;

      if (!finalDate) {
        return res.status(400).json({
          success: false,
          error: "finalDate is required",
        });
      }

      // Find meeting
      const meeting = await Meeting.findById(id).populate("patient doctor");
      if (!meeting) {
        return res.status(404).json({
          success: false,
          error: "Meeting not found",
        });
      }

      // Verify doctor access
      if (
        meeting.doctor._id.toString() !== req.user.id &&
        req.user.role !== "ADMIN"
      ) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to reschedule this meeting",
        });
      }

      // Validate new date
      const newDate = new Date(finalDate);
      if (newDate <= new Date()) {
        return res.status(400).json({
          success: false,
          error: "New date must be in the future",
        });
      }

      // Generate Jitsi room if this is first acceptance
      let roomData = null;
      if (!meeting.jitsiRoomId) {
        roomData = await jitsiService.createRoom(
          meeting.patient._id.toString(),
          meeting.doctor._id.toString(),
        );
      }

      // Update meeting
      meeting.status = "RESCHEDULED";
      meeting.finalDate = newDate;
      meeting.reason = reason || null;
      if (roomData) {
        meeting.jitsiRoomId = roomData.roomId;
        meeting.jitsiUrl = roomData.jitsiUrl;
      }
      meeting.rescheduledAt = new Date();
      await meeting.save();

      console.log(`[MEETING] Meeting rescheduled: ${id} to ${newDate}`);

      res.json({
        success: true,
        message: "Meeting rescheduled successfully",
        meeting,
      });
    } catch (error) {
      console.error("[MEETING] Reschedule error:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to reschedule meeting",
      });
    }
  },
);

/**
 * GET /meeting/patient/:patientId
 * Get meeting details for a patient
 */
router.get("/patient/:patientId", auth, async (req, res) => {
  try {
    const { patientId } = req.params;

    // Verify patient access
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: "Patient not found",
      });
    }

    if (
      patient.createdBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN" &&
      req.user.role !== "DOCTOR"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to view this patient's meetings",
      });
    }

    // Get meeting
    const meeting = await Meeting.findOne({
      patient: patientId,
      status: { $in: ["PENDING", "SCHEDULED", "RESCHEDULED"] },
    }).populate("doctor patient operator");

    res.json({
      success: true,
      meeting: meeting || null,
    });
  } catch (error) {
    console.error("[MEETING] Get patient meetings error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to retrieve meeting",
    });
  }
});

/**
 * GET /meeting/doctor/:doctorId?status=PENDING
 * Get meetings for a doctor (with optional status filter)
 */
router.get("/doctor/:doctorId", auth, async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { status } = req.query;

    // Verify doctor access
    if (doctorId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        error: "Not authorized to view these meetings",
      });
    }

    // Build query
    const query = { doctor: doctorId };
    if (status) {
      query.status = status.toUpperCase();
    }

    // Get meetings
    const meetings = await Meeting.find(query)
      .populate("patient")
      .populate("doctor")
      .populate("operator")
      .sort({ proposedDate: 1 });

    res.json({
      success: true,
      meetings,
      count: meetings.length,
    });
  } catch (error) {
    console.error("[MEETING] Get doctor meetings error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to retrieve meetings",
    });
  }
});

/**
 * PUT /meeting/:id/complete
 * Mark meeting as completed
 */
router.put("/meeting/:id/complete", auth, async (req, res) => {
  try {
    const { id } = req.params;

    const meeting = await Meeting.findById(id);
    if (!meeting) {
      return res.status(404).json({
        success: false,
        error: "Meeting not found",
      });
    }

    // Verify authorization (doctor, operator, or admin)
    if (
      meeting.doctor.toString() !== req.user.id &&
      meeting.operator.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to complete this meeting",
      });
    }

    meeting.status = "COMPLETED";
    meeting.completedAt = new Date();
    await meeting.save();

    console.log(`[MEETING] Meeting completed: ${id}`);

    res.json({
      success: true,
      message: "Meeting marked as completed",
      meeting,
    });
  } catch (error) {
    console.error("[MEETING] Complete error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to complete meeting",
    });
  }
});

/**
 * DELETE /meeting/:id
 * Cancel a meeting (only if PENDING)
 */
router.delete("/meeting/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    const meeting = await Meeting.findById(id);
    if (!meeting) {
      return res.status(404).json({
        success: false,
        error: "Meeting not found",
      });
    }

    // Only allow cancellation of PENDING meetings
    if (meeting.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        error: "Can only cancel PENDING meetings",
      });
    }

    // Verify authorization
    if (
      meeting.operator.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to cancel this meeting",
      });
    }

    await Meeting.findByIdAndDelete(id);

    console.log(`[MEETING] Meeting cancelled: ${id}`);

    res.json({
      success: true,
      message: "Meeting cancelled",
    });
  } catch (error) {
    console.error("[MEETING] Delete error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to cancel meeting",
    });
  }
});

module.exports = router;
