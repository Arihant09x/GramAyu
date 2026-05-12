// src/validations/patientValidation.ts
import { z } from "zod";

// Basic Info Schema
export const basicInfoSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be less than 50 characters")
    .regex(
      /^[a-zA-Z\s\-\.]+$/,
      "Name can only contain letters, spaces, dots, and hyphens",
    ),
  age: z
    .string()
    .regex(/^\d+$/, "Age must be a number")
    .transform(Number)
    .pipe(
      z
        .number()
        .min(0, "Age must be at least 0")
        .max(120, "Age must be less than 120"),
    ),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], {
    errorMap: () => ({ message: "Please select a valid gender" }),
  }),
  phone: z
    .string()
    .regex(
      /^[6-9]\d{9}$/,
      "Enter a valid 10-digit Indian phone number (starts with 6-9)",
    ),
  village: z
    .string()
    .min(2, "Village/Town name must be at least 2 characters")
    .max(100, "Village/Town name is too long"),
  photoUrl: z.string().nullable().optional(),
});

// Symptom Schema
export const symptomSchema = z.object({
  name: z.string().min(1, "Symptom name is required"),
  severity: z
    .number()
    .min(1, "Severity must be at least 1")
    .max(10, "Severity cannot exceed 10"),
  duration: z.string().min(1, "Please select duration"),
  description: z.string().optional(),
});

// Medical Info Schema
export const medicalInfoSchema = z.object({
  symptoms: z
    .array(symptomSchema)
    .min(1, "At least one symptom is required")
    .max(20, "Cannot add more than 20 symptoms"),
  additionalNotes: z
    .string()
    .max(500, "Additional notes cannot exceed 500 characters")
    .optional(),
});

// Vitals Schema
export const vitalsSchema = z.object({
  temperature: z
    .number()
    .min(95, "Temperature seems too low (min 95°F)")
    .max(108, "Temperature seems too high (max 108°F)"),
  heartRate: z
    .number()
    .min(30, "Heart rate seems too low (min 30 BPM)")
    .max(200, "Heart rate seems too high (max 200 BPM)"),
  spo2: z
    .number()
    .min(50, "SpO2 level seems too low (min 50%)")
    .max(100, "SpO2 cannot exceed 100%"),
  bp: z
    .string()
    .regex(/^\d{2,3}\/\d{2,3}$/, "Invalid BP format. Use format: 120/80"),
  glucose: z
    .number()
    .min(40, "Glucose level seems too low (min 40 mg/dL)")
    .max(500, "Glucose level seems too high (max 500 mg/dL)"),
});

// Type inference
export type BasicInfoType = z.infer<typeof basicInfoSchema>;
export type MedicalInfoType = z.infer<typeof medicalInfoSchema>;
export type VitalsType = z.infer<typeof vitalsSchema>;
