const mongoose = require("mongoose");

const deviceSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    deviceType: {
      type: String,
      enum: ["ESP32", "ESP8266", "RaspberryPi"],
      default: "ESP32",
    },
    firmwareVersion: {
      type: String,
      default: "5.0",
    },
    status: {
      type: String,
      enum: ["active", "inactive", "maintenance"],
      default: "active",
    },
    isMonitoring: {
      type: Boolean,
      default: false,
    },
    currentPatientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      default: null,
    },
    currentSessionId: {
      type: String,
      default: null,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Map,
      of: String,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Device", deviceSchema);
