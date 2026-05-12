import { create } from "zustand";
import type { Vitals, VitalStatus } from "../types";

interface VitalsStoreState {
  vitals: Record<string, Vitals>;
  lastUpdate: Record<string, number>;

  setVitals: (patientId: string, vitals: Vitals) => void;
  getVitals: (patientId: string) => Vitals | null;
  clearVitals: () => void;
}

export const useVitalsStore = create<VitalsStoreState>((set, get) => ({
  vitals: {},
  lastUpdate: {},

  setVitals: (patientId, vitals) =>
    set((state) => ({
      vitals: {
        ...state.vitals,
        [patientId]: vitals,
      },
      lastUpdate: {
        ...state.lastUpdate,
        [patientId]: Date.now(),
      },
    })),

  getVitals: (patientId) => {
    const state = get();
    return state.vitals[patientId] || null;
  },

  clearVitals: () => set({ vitals: {}, lastUpdate: {} }),
}));

// Utility function to determine vital status
export const getVitalStatus = (key: string, value: number): VitalStatus => {
  switch (key) {
    case "temperature":
      if (value > 39.5 || value < 35) return "critical";
      if (value > 38.5 || value < 36) return "warning";
      return "normal";
    case "spo2":
      if (value < 85) return "critical";
      if (value < 92) return "warning";
      return "normal";
    case "heartRate":
      if (value > 120 || value < 50) return "critical";
      if (value > 100 || value < 60) return "warning";
      return "normal";
    case "glucose":
      if (value > 300 || value < 70) return "critical";
      if (value > 200 || value < 100) return "warning";
      return "normal";
    default:
      return "normal";
  }
};

export const getStatusColor = (status: VitalStatus) => {
  switch (status) {
    case "critical":
      return "bg-red-50 border-red-200 text-red-700";
    case "warning":
      return "bg-yellow-50 border-yellow-200 text-yellow-700";
    default:
      return "bg-green-50 border-green-200 text-green-700";
  }
};
