// Auth Types
export type UserRole = "ADMIN" | "OPERATOR" | "DOCTOR";

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  profilePic?: string;
  role: UserRole;
  phone?: string;
  village?: string;
  assignedOperators?: string[];
  createdAt?: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
}

// Patient Types
export interface Treatment {
  medicines?: string[];
  diet?: string[];
  advice?: string[];
  followUpDays?: number;
  status?: string;
}

export interface Patient {
  _id: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  village: string;
  photo?: string;
  symptoms: string[];
  duration?: string;
  severity?: number;
  voiceNotes?: string;
  status: "NEW" | "IN_PROGRESS" | "COMPLETED" | "EMERGENCY";
  isEmergency?: boolean;
  isDoctorRequired?: boolean;
  createdBy: string;
  assignedDoctor?: string;
  treatment?: Treatment;
  history: Visit[];
  vitals?: Vitals;
  aiAnalysis?: AIAnalysis;
  recommendations?: Recommendations;
  createdAt: string;
  updatedAt: string;
}

// Visit Types
export interface Visit {
  visitDate: string;
  symptoms: string[];
  vitals: Vitals;
  aiAnalysis: AIAnalysis;
  recommendations: Recommendations;
}

// Vitals Types
export interface Vitals {
  temperature: number;
  spo2: number;
  heartRate: number;
  bp: string;
  glucose: number;
  timestamp?: string;
}

export type VitalStatus = "critical" | "warning" | "normal";

// AI Report Types
export interface AIAnalysis {
  disease: string;
  confidence: number;
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  explanation: string;
  mlDisease?: string;
  llmValidation?: Record<string, any>;
}

export interface Recommendations {
  medicines: string[];
  advice: string[];
  diet: string[];
  followUpQuestions: string[];
  doctorRequired: boolean;
  emergency: boolean;
  followUpDays?: number;
}

export interface AIReport {
  quickResponse: {
    disease: string;
    riskLevel: string;
    confidence: number;
    emergency: boolean;
    doctorRequired: boolean;
    explanation: string;
  };
  fullReport: {
    medicines: string[];
    diet: string[];
    advice: string[];
    followUpQuestions: string[];
  };
  diagnostic: {
    mlPrediction: string;
    mlSeverity: number;
    symptoms: string[];
    vitals: Vitals;
  };
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  details?: any;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
}
