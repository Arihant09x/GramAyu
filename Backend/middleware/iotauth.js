/**
 * IoT Device Authentication Middleware
 * Validates device API key and tracks device access
 */
module.exports = (req, res, next) => {
  // Get API key from headers
  const apiKey = req.headers["x-device-key"];
  const deviceId = req.headers["x-device-id"];

  // ===== VALIDATION =====

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: "Missing API key header (x-device-key)",
      code: "MISSING_API_KEY",
    });
  }

  // Check if API key matches
  if (apiKey !== process.env.IOT_DEVICE_KEY) {
    console.warn(
      `⚠️ UNAUTHORIZED IOT ACCESS: Invalid key from device ${deviceId}`,
    );
    return res.status(401).json({
      success: false,
      error: "Invalid API key",
      code: "UNAUTHORIZED",
    });
  }

  // Validate device ID format (optional but recommended)
  if (deviceId && typeof deviceId !== "string") {
    return res.status(400).json({
      success: false,
      error: "Invalid deviceId format",
      code: "INVALID_DEVICE_ID",
    });
  }

  // ===== LOGGING =====

  // Attach device info to request for later use
  req.device = {
    id: deviceId || "UNKNOWN",
    authenticatedAt: new Date(),
  };

  next();
};
