/**
 * AI Service Client
 * Handles communication with Python ML microservice with error handling
 */

const axios = require("axios");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:5000";
const AI_API_KEY = process.env.AI_API_KEY || "gramayu_backend_secret_2026";
const AI_TIMEOUT = parseInt(process.env.AI_TIMEOUT || "30000");

class AIServiceClient {
  constructor() {
    this.client = axios.create({
      baseURL: AI_SERVICE_URL,
      timeout: AI_TIMEOUT,
      headers: {
        "X-API-Key": AI_API_KEY,
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Predict disease from symptoms
   * @param {string[]} symptoms - List of symptoms
   * @returns {Promise<Object>} Prediction result with disease, description, precautions, severity
   */
  async predictDisease(symptoms) {
    try {
      if (!symptoms || symptoms.length === 0) {
        throw new Error("Symptoms array cannot be empty");
      }

      const response = await this.client.post("/predict", {
        symptoms: symptoms.map((s) => s.trim().toLowerCase()),
      });

      if (!response.data.success) {
        const errorMessage =
          response.data.error || response.data.data?.error || "Prediction failed";
        throw new Error(errorMessage);
      }

      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: this._formatError(error),
      };
    }
  }

  /**
   * Predict symptoms from vitals
   * @param {Object} vitals
   * @returns {Promise<Object>} Prediction result with predicted symptoms
   */
  async predictSymptoms(vitals) {
    try {
      if (!vitals || typeof vitals !== "object") {
        throw new Error("Vitals object is required");
      }

      const response = await this.client.post("/predict-symptoms", {
        vitals,
      });

      if (!response.data.success) {
        const errorMessage =
          response.data.error || response.data.data?.error || "Symptom prediction failed";
        throw new Error(errorMessage);
      }

      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: this._formatError(error),
      };
    }
  }

  /**
   * Get all valid symptoms
   * @returns {Promise<Object>} List of valid symptoms
   */
  async getValidSymptoms() {
    try {
      const response = await this.client.get("/symptoms");

      if (!response.data.success) {
        throw new Error("Failed to fetch symptoms");
      }

      return {
        success: true,
        symptoms: response.data.symptoms,
        total: response.data.total_symptoms,
      };
    } catch (error) {
      return {
        success: false,
        error: this._formatError(error),
      };
    }
  }

  /**
   * Get all diseases the model can predict
   * @returns {Promise<Object>} List of diseases
   */
  async getValidDiseases() {
    try {
      const response = await this.client.get("/diseases");

      if (!response.data.success) {
        throw new Error("Failed to fetch diseases");
      }

      return {
        success: true,
        diseases: response.data.diseases,
        total: response.data.total_diseases,
      };
    } catch (error) {
      return {
        success: false,
        error: this._formatError(error),
      };
    }
  }

  /**
   * Health check for AI service
   * @returns {Promise<boolean>} Service status
   */
  async healthCheck() {
    try {
      const response = await axios.get(`${AI_SERVICE_URL}/`, {
        timeout: 5000,
      });
      return response.status === 200;
    } catch (error) {
      console.error("AI Service health check failed:", error.message);
      return false;
    }
  }

  /**
   * Format error response
   * @private
   */
  _formatError(error) {
    const serverMessage =
      error.response?.data?.error ||
      error.response?.data?.data?.error ||
      error.response?.data?.message ||
      error.response?.data;

    if (serverMessage) {
      return Array.isArray(serverMessage)
        ? serverMessage.join(" | ")
        : typeof serverMessage === "object"
        ? JSON.stringify(serverMessage)
        : serverMessage;
    }

    if (error.response?.status === 401) {
      return "Authentication failed - Invalid API key";
    }
    if (error.response?.status === 403) {
      return "Access denied - Invalid credentials";
    }
    if (error.code === "ECONNREFUSED") {
      return "AI Service is not running - Connection refused";
    }
    if (error.code === "ENOTFOUND") {
      return "AI Service host not found - Check AI_SERVICE_URL";
    }
    if (error.code === "ETIMEDOUT") {
      return "AI Service request timed out";
    }
    return error.message || "Unknown error occurred";
  }
}

module.exports = new AIServiceClient();
