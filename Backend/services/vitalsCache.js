// services/vitalsCache.js
/**
 * Simple in-memory cache for real-time vitals
 */

class VitalsCache {
  constructor() {
    this.cache = new Map();
  }

  /**
   * Store latest vitals for a patient
   */
  set(patientId, vitals) {
    this.cache.set(patientId, {
      ...vitals,
      _timestamp: Date.now(),
    });
    console.log(`[CACHE] ✅ Stored for patient ${patientId}:`, vitals);
    return true;
  }

  /**
   * Get latest vitals for a patient
   */
  get(patientId) {
    const vitals = this.cache.get(patientId);
    if (vitals) {
      console.log(`[CACHE] 📤 Retrieved for patient ${patientId}:`, vitals);
      return vitals;
    }
    console.log(`[CACHE] ❌ No cache found for patient ${patientId}`);
    return null;
  }

  /**
   * Check if cache exists
   */
  has(patientId) {
    return this.cache.has(patientId);
  }

  /**
   * Clear cache for a patient
   */
  clear(patientId) {
    const deleted = this.cache.delete(patientId);
    console.log(`[CACHE] 🗑️ Cleared for patient ${patientId}: ${deleted}`);
    return deleted;
  }

  /**
   * Get all cache keys
   */
  keys() {
    return Array.from(this.cache.keys());
  }

  /**
   * Clear all cache
   */
  clearAll() {
    this.cache.clear();
    console.log(`[CACHE] 🗑️ Cleared all cache`);
  }
}

module.exports = new VitalsCache();
