/**
 * Meeting Model - Store doctor-patient meeting requests and schedules
 */
const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
  {
    // References
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    operator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Status tracking
    status: {
      type: String,
      enum: ["PENDING", "SCHEDULED", "RESCHEDULED", "COMPLETED", "CANCELLED"],
      default: "PENDING",
    },

    // Dates
    proposedDate: {
      type: Date,
      required: true,
    },
    finalDate: Date, // Doctor's accepted or rescheduled date

    // Meeting details
    reason: String, // Reschedule reason (optional)
    jitsiRoomId: String, // Unique room identifier for Jitsi
    jitsiUrl: String, // Full Jitsi URL

    // Tracking
    acceptedAt: Date,
    rescheduledAt: Date,
    completedAt: Date,

    // Notes
    notes: String,

    timestamps: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

// Index for faster queries
meetingSchema.index({ patient: 1, status: 1 });
meetingSchema.index({ doctor: 1, status: 1 });
meetingSchema.index({ operator: 1 });

module.exports = mongoose.model("Meeting", meetingSchema);
