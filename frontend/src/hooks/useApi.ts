import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { patientAPI } from "../api/patient";
import { vitalsAPI } from "../api/vitals";
import { useVitalsStore } from "../store/vitalsStore";
import { showToast } from "../utils/toastConfig";
import { useAuthStore } from "../store/authStore";
import { doctorAPI } from "../api/doctor";

// Hook for patient data
export const usePatient = (patientId: string) => {
  return useQuery({
    queryKey: ["patient", patientId],
    queryFn: async () => {
      console.log(`📡 Fetching patient ${patientId}...`);

      const storedAuth = localStorage.getItem("auth-storage");
      if (!storedAuth) {
        throw new Error("No auth token found");
      }

      const authData = JSON.parse(storedAuth);
      const token = authData?.state?.token;

      if (!token) {
        throw new Error("Token missing");
      }

      console.log(`✅ Token found, making request`);

      const response = await patientAPI.getPatient(patientId);
      console.log(`✅ Patient data received`);

      return response.data.data || response.data.patient || response.data;
    },
    enabled: !!patientId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });
};

// REMOVED auto-polling - Changed to manual fetch only
// This hook now returns a function to fetch vitals on demand
// Hook for manual vitals fetch
export const useVitalsManual = () => {
  return useMutation({
    mutationFn: async (patientId: string) => {
      console.log(`📡 Manually fetching vitals for patient ${patientId}...`);

      const storedAuth = localStorage.getItem("auth-storage");
      if (!storedAuth) {
        throw new Error("No auth token found");
      }

      const authData = JSON.parse(storedAuth);
      const token = authData?.state?.token;

      if (!token) {
        throw new Error("Token missing");
      }

      try {
        const response = await vitalsAPI.getPatientVitals(patientId);
        console.log("✅ Vitals fetched:", response.data.data);
        return response.data.data;
      } catch (error: any) {
        console.error("Failed to fetch vitals:", error);
        throw error;
      }
    },
  });
};

// Add this to your useApi.ts file

// Hook for doctor's patient view
export const useDoctorPatient = (patientId: string) => {
  return useQuery({
    queryKey: ["doctor-patient", patientId],
    queryFn: async () => {
      console.log(`📡 Doctor fetching patient ${patientId}...`);

      const storedAuth = localStorage.getItem("auth-storage");
      if (!storedAuth) {
        throw new Error("No auth token found");
      }

      const authData = JSON.parse(storedAuth);
      const token = authData?.state?.token;
      const userRole = authData?.state?.user?.role;

      if (!token) {
        throw new Error("Token missing");
      }

      if (userRole !== "DOCTOR") {
        throw new Error("Access denied. Doctor role required.");
      }

      const response = await doctorAPI.getPatient(patientId);
      console.log(`✅ Patient data received`);

      return response.data.data || response.data.patient || response.data;
    },
    enabled: !!patientId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });
};

// Hook for add visit - Now fetches vitals first, then creates report
export const useAddVisit = () => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async ({
      patientId,
      symptoms,
    }: {
      patientId: string;
      symptoms: string[];
    }) => {
      // Step 1: Fetch current vitals first
      console.log("Step 1: Fetching current vitals...");

      let currentToken = token;
      if (!currentToken) {
        const storedAuth = localStorage.getItem("auth-storage");
        if (storedAuth) {
          const authData = JSON.parse(storedAuth);
          currentToken = authData?.state?.token;
        }
      }

      if (!currentToken) {
        throw new Error("No authentication token");
      }

      // Get vitals
      const vitalsResponse = await vitalsAPI.getPatientVitals(patientId);
      const vitals =
        vitalsResponse.data.data?.currentVitals || vitalsResponse.data.data;

      if (!vitals || Object.keys(vitals).length === 0) {
        throw new Error(
          "No vitals data available. Please ensure patient has vitals recorded.",
        );
      }

      console.log("Step 2: Vitals fetched:", vitals);

      // Step 2: Add visit with symptoms and vitals
      console.log("Step 3: Adding visit with AI report...");
      const response = await patientAPI.addVisit(patientId, {
        symptoms,
        vitals,
      });

      return response.data;
    },
    onSuccess: (data, { patientId }) => {
      queryClient.invalidateQueries({ queryKey: ["patient", patientId] });
      showToast.success("AI Report generated successfully!");
    },
    onError: (error: any) => {
      console.error("Add visit error:", error);
      showToast.error(
        error.response?.data?.error || error.message || "Failed to add visit",
      );
    },
  });
};

// Rest of the hooks remain the same
export const useSearchPatient = (name: string, enabled = false) => {
  return useQuery({
    queryKey: ["search-patient", name],
    queryFn: () => patientAPI.searchPatient(name).then((res) => res.data.data),
    enabled: enabled && !!name,
  });
};

export const useUpdatePatient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ patientId, data }: { patientId: string; data: any }) =>
      patientAPI.updatePatient(patientId, data).then((res) => res.data),
    onSuccess: (_, { patientId }) => {
      queryClient.invalidateQueries({ queryKey: ["patient", patientId] });
    },
  });
};
