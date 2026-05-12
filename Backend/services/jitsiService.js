/**
 * Jitsi Service - Handle Jitsi room creation and URL generation
 */

/**
 * Create a unique Jitsi room name
 * Format: gramayu-{patientId}-{timestamp}
 * @param {string} patientId - Patient ID
 * @returns {string} - Unique room name
 */
function generateRoomName(patientId) {
  const timestamp = Date.now();
  // Jitsi room names must be alphanumeric and hyphens only
  return `gramayu-${patientId.substring(0, 8)}-${timestamp}`.toLowerCase();
}

/**
 * Generate full Jitsi URL for a meeting room
 * @param {string} roomName - Room name
 * @returns {string} - Full Jitsi URL
 */
function generateJitsiUrl(roomName) {
  const jitsiDomain = process.env.JITSI_DOMAIN || "meet.jit.si";
  return `https://${jitsiDomain}/${roomName}`;
}

/**
 * Create a Jitsi room for a doctor-patient meeting
 * @param {string} patientId - Patient ID
 * @param {string} doctorId - Doctor ID
 * @returns {Promise<{roomName, jitsiUrl, roomId}>}
 */
async function createRoom(patientId, doctorId) {
  try {
    console.log(
      `[JITSI] Creating room for patient: ${patientId}, doctor: ${doctorId}`,
    );

    const roomName = generateRoomName(patientId);
    const jitsiUrl = generateJitsiUrl(roomName);

    const roomData = {
      roomName,
      jitsiUrl,
      roomId: roomName,
      createdAt: new Date(),
      participants: {
        doctor: doctorId,
        patient: patientId,
      },
    };

    console.log(`[JITSI] Room created successfully: ${roomName}`);

    return roomData;
  } catch (error) {
    console.error("[JITSI] Error creating room:", error);
    throw error;
  }
}

/**
 * Validate Jitsi URL format
 * @param {string} url - URL to validate
 * @returns {boolean}
 */
function isValidJitsiUrl(url) {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.includes("jit.si") || parsed.hostname.includes("meet.")
    );
  } catch {
    return false;
  }
}

/**
 * Parse room name from Jitsi URL
 * @param {string} url - Jitsi URL
 * @returns {string|null} - Room name or null
 */
function extractRoomName(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.substring(1); // Remove leading slash
  } catch {
    return null;
  }
}

module.exports = {
  generateRoomName,
  generateJitsiUrl,
  createRoom,
  isValidJitsiUrl,
  extractRoomName,
};
