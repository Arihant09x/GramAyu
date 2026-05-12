import axios from "axios";
import type { AxiosInstance, InternalAxiosRequestConfig } from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - ALWAYS add token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Get token from localStorage directly
    let token = null;
    try {
      const storedAuth = localStorage.getItem("auth-storage");
      if (storedAuth) {
        const authData = JSON.parse(storedAuth);
        token = authData?.state?.token;
        console.log(`🔐 Request to ${config.url} - Token exists: ${!!token}`);
      }
    } catch (error) {
      console.error("Error getting token:", error);
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn(`⚠️ No token for request: ${config.url}`);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error(`❌ API Error: ${error.config?.url}`, error.response?.status);
    if (error.response?.status === 401) {
      console.log("401 Unauthorized - NOT redirecting automatically");
      // Don't redirect automatically - let component handle it
    }
    return Promise.reject(error);
  },
);

export default apiClient;
