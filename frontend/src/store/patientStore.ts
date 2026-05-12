import { create } from "zustand";
import type { Patient, Vitals } from "../types";

interface PatientStoreState {
  selectedPatient: Patient | null;
  patients: Patient[];
  isLoading: boolean;

  setSelectedPatient: (patient: Patient | null) => void;
  setPatients: (patients: Patient[]) => void;
  addPatient: (patient: Patient) => void;
  updatePatient: (patientId: string, updates: Partial<Patient>) => void;
  setLoading: (loading: boolean) => void;
}

export const usePatientStore = create<PatientStoreState>((set) => ({
  selectedPatient: null,
  patients: [],
  isLoading: false,

  setSelectedPatient: (patient) => set({ selectedPatient: patient }),

  setPatients: (patients) => set({ patients }),

  addPatient: (patient) =>
    set((state) => ({
      patients: [patient, ...state.patients],
    })),

  updatePatient: (patientId, updates) =>
    set((state) => ({
      patients: state.patients.map((p) =>
        p._id === patientId ? { ...p, ...updates } : p,
      ),
      selectedPatient:
        state.selectedPatient?._id === patientId
          ? { ...state.selectedPatient, ...updates }
          : state.selectedPatient,
    })),

  setLoading: (loading) => set({ isLoading: loading }),
}));
