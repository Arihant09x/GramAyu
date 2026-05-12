import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MainLayout } from "../../layouts/MainLayout";
import { Loader } from "../../components/Loader";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";
import { patientAPI } from "../../api/patient";
import { showToast } from "../../utils/toastConfig";
import {
  uploadImageToCloudinary,
  validateImageFile,
} from "../../utils/cloudinary";
import {
  Upload,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  HeartPulse,
  Stethoscope,
  User,
  MapPin,
  AlertCircle,
  Thermometer,
  Activity,
  Droplet,
  Wind,
  Wifi,
  WifiOff,
  RefreshCw,
} from "lucide-react";
import apiClient from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import VoiceAssistant from "../../components/VoiceAssistant";

const debugAPIResponse = (response: any, endpoint: string) => {
  console.log(`[DEBUG] ${endpoint} Response:`, {
    status: response.status,
    data: response.data,
    success: response.data?.success,
    message: response.data?.message,
  });
};

type Step = "basic" | "medical" | "doctor" | "vitals" | "complete";

interface BasicData {
  name: string;
  age: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  village: string;
  photoUrl: string | null;
}

interface SymptomWithSeverity {
  name: string;
  severity: number;
  duration: string;
  description?: string;
}

interface MedicalData {
  symptoms: SymptomWithSeverity[];
  additionalNotes: string;
}

interface VitalsData {
  temperature: number;
  heartRate: number;
  spo2: number;
  bp: string;
  glucose: number;
  humidity?: number;
}

// IoT Device Configuration
const IOT_DEVICE_ID = "ESP32_PATIENT_01"; // This should come from config or device selection

// Local storage keys
const STORAGE_KEYS = {
  BASIC_DATA: "patient_registration_basic",
  MEDICAL_DATA: "patient_registration_medical",
  SELECTED_DOCTOR: "patient_registration_doctor",
  VITALS_DATA: "patient_registration_vitals",
  CURRENT_STEP: "patient_registration_step",
  FORM_INITIALIZED: "patient_registration_initialized",
};

const clearPersistedData = () => {
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key !== STORAGE_KEYS.FORM_INITIALIZED) {
      localStorage.removeItem(key);
    }
  });
};

const persistData = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

const loadPersistedData = (key: string) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : null;
};

export const AddPatientPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState<Step>(() => {
    const isInitialized =
      localStorage.getItem(STORAGE_KEYS.FORM_INITIALIZED) === "true";
    if (isInitialized) {
      const savedStep = loadPersistedData(STORAGE_KEYS.CURRENT_STEP);
      return savedStep || "basic";
    }
    return "basic";
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isFetchingVitals, setIsFetchingVitals] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const { token, isAuthenticated, user } = useAuthStore();

  // IoT Monitoring State
  const [isMonitoringActive, setIsMonitoringActive] = useState(false);
  const [monitoringSessionId, setMonitoringSessionId] = useState<string | null>(
    null,
  );
  const [deviceStatus, setDeviceStatus] = useState<
    "connected" | "disconnected" | "checking"
  >("checking");
  const [lastVitalsUpdate, setLastVitalsUpdate] = useState<Date | null>(null);

  // Load persisted data
  const [basicData, setBasicData] = useState<BasicData>(() => {
    const saved = loadPersistedData(STORAGE_KEYS.BASIC_DATA);
    return (
      saved || {
        name: "",
        age: "",
        gender: "MALE",
        phone: "",
        village: "",
        photoUrl: null,
      }
    );
  });

  const [medicalData, setMedicalData] = useState<MedicalData>(() => {
    const saved = loadPersistedData(STORAGE_KEYS.MEDICAL_DATA);
    return (
      saved || {
        symptoms: [],
        additionalNotes: "",
      }
    );
  });

  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(() => {
    return loadPersistedData(STORAGE_KEYS.SELECTED_DOCTOR);
  });

  const [vitalsData, setVitalsData] = useState<VitalsData>(() => {
    const saved = loadPersistedData(STORAGE_KEYS.VITALS_DATA);
    return (
      saved || {
        temperature: 0,
        heartRate: 0,
        spo2: 0,
        bp: "0/0",
        glucose: 0,
      }
    );
  });

  const [patientId, setPatientId] = useState<string | null>(null);
  const [fullReport, setFullReport] = useState<any>(null);

  // REMOVED: useDemoVitals toggle - Now always use real IoT

  // Symptom search and selection
  const [symptomSearch, setSymptomSearch] = useState("");
  const [selectedSymptomSeverity, setSelectedSymptomSeverity] = useState(5);
  const [selectedSymptomDuration, setSelectedSymptomDuration] =
    useState("1-2 days");
  const [selectedSymptomDescription, setSelectedSymptomDescription] =
    useState("");
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const [voiceFollowUpQuestions, setVoiceFollowUpQuestions] = useState<
    string[]
  >([]);

  // Fetch symptoms from backend
  const { data: availableSymptoms = [], isLoading: symptomsLoading } = useQuery(
    {
      queryKey: ["symptoms"],
      queryFn: async () => {
        try {
          const response = await fetch("http://localhost:3000/api/ai/symptoms");
          const data = await response.json();
          console.log("Symptoms API response:", data);
          if (data.success && Array.isArray(data.symptoms)) {
            return data.symptoms;
          }
          return [
            "Fever (बुखार)",
            "Cough (खांसी)",
            "Headache (सिरदर्द)",
            "Cold (जुकाम)",
            "Body Pain (शरीर में दर्द)",
            "Weakness (कमजोरी)",
          ];
        } catch (error) {
          console.error("Error fetching symptoms:", error);
          return [
            "Fever (बुखार)",
            "Cough (खांसी)",
            "Headache (सिरदर्द)",
            "Cold (जुकाम)",
            "Body Pain (शरीर में दर्द)",
            "Weakness (कमजोरी)",
          ];
        }
      },
      staleTime: 5 * 60 * 1000,
    },
  );

  const filteredSymptoms = availableSymptoms.filter((s: string) =>
    s.toLowerCase().includes(symptomSearch.toLowerCase()),
  );

  // Fetch doctors
  const { data: doctors = [], refetch: refetchDoctors } = useQuery({
    queryKey: ["nearby-doctors", basicData.village],
    queryFn: async () => {
      try {
        const response = await patientAPI.getDoctors();
        const doctorsData =
          response.data?.data?.doctors ||
          response.data?.doctors ||
          response.data ||
          [];
        return Array.isArray(doctorsData) ? doctorsData : [];
      } catch (error) {
        console.error("Error fetching doctors:", error);
        return [];
      }
    },
    enabled: false,
  });

  // ===== IoT MONITORING MUTATIONS =====

  // Start monitoring session
  const startMonitoringMutation = useMutation({
    mutationFn: async (patientId: string) => {
      // Helper function to get token from your nested state
      console.log("Starting monitoring with:", {
        patientId,
        deviceId: IOT_DEVICE_ID,
      });
      console.log(
        "Token found:",
        token ? "Yes (length: " + token.length + ")" : "No",
      );

      if (!token) {
        throw new Error("Not authenticated. Please login again.");
      }

      const response = await fetch(
        "http://localhost:3000/api/monitoring/start",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            patientId: patientId,
            deviceId: IOT_DEVICE_ID,
          }),
        },
      );

      const data = await response.json();
      console.log("Monitoring start response:", data);

      if (!data.success) {
        throw new Error(data.error);
      }
      return data;
    },
    onSuccess: (data) => {
      setIsMonitoringActive(true);
      setMonitoringSessionId(data.sessionId);
      showToast.success("IoT monitoring started!");
      startPollingVitals();
    },
    onError: (error: any) => {
      console.error("Failed to start monitoring:", error);
      showToast.error(error.message || "Failed to start IoT monitoring");
      setDeviceStatus("disconnected");
    },
  });

  // Stop monitoring session
  const stopMonitoringMutation = useMutation({
    mutationFn: async () => {
      console.log("[STOP] Stopping monitoring for device:", IOT_DEVICE_ID);
      const token = useAuthStore.getState().token;
      if (!token) throw new Error("No auth token");

      const response = await fetch(
        "http://localhost:3000/api/monitoring/stop",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ deviceId: IOT_DEVICE_ID }),
        },
      );

      const data = await response.json();
      if (!data.success) throw new Error(data.error || "Stop failed");
      return data;
    },
    onSuccess: () => {
      setIsMonitoringActive(false);
      setMonitoringSessionId(null);
      stopPollingVitals();
      showToast.success("IoT monitoring stopped successfully");
    },
    onError: (error: any) => {
      console.error("[STOP] Error stopping monitoring:", error);
      showToast.error(
        error.message || "Failed to stop monitoring, but continuing",
      );
      // Still clear frontend state and stop polling
      setIsMonitoringActive(false);
      stopPollingVitals();
    },
  });

  // Check device status
  const checkDeviceStatus = async () => {
    try {
      setDeviceStatus("checking");
      const response = await apiClient.get(
        `/api/iot/status?deviceId=${IOT_DEVICE_ID}`,
      );
      if (response.data.success) {
        setDeviceStatus(
          response.data.isMonitoring ? "connected" : "disconnected",
        );
        if (response.data.isMonitoring) {
          setIsMonitoringActive(true);
          setMonitoringSessionId(response.data.sessionId);
        }
        return response.data;
      }
    } catch (error) {
      console.error("Device status check failed:", error);
      setDeviceStatus("disconnected");
      return null;
    }
  };

  // Poll for vitals from IoT device
  let vitalsPollingInterval: NodeJS.Timeout | null = null;

  const startPollingVitals = () => {
    if (vitalsPollingInterval) clearInterval(vitalsPollingInterval);
    vitalsPollingInterval = setInterval(async () => {
      if (isMonitoringActive && patientId) {
        await fetchLatestVitals();
      }
    }, 5000); // Poll every 5 seconds
  };

  const stopPollingVitals = () => {
    if (vitalsPollingInterval) {
      clearInterval(vitalsPollingInterval);
      vitalsPollingInterval = null;
    }
  };

  const fetchLatestVitals = async () => {
    if (!patientId) {
      console.log("[VITALS] No patientId yet");
      return;
    }

    try {
      console.log(`[VITALS] Fetching vitals for patient: ${patientId}`);

      const response = await fetch(
        `http://localhost:3000/api/iot/vitals/${patientId}`,
        {
          headers: {
            "x-device-key": "gramayu_backend_secret_2026",
            "x-device-id": "ESP32_PATIENT_01",
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();
      console.log("[VITALS] Response received:", JSON.stringify(data, null, 2));

      if (data.success && data.data.currentVitals) {
        const vitals = data.data.currentVitals;
        console.log("[VITALS] Current vitals from cache:", vitals);
        console.log("[VITALS] HeartRate from cache:", vitals.heartRate);
        console.log("[VITALS] Temperature from cache:", vitals.temperature);
        console.log("[VITALS] SpO2 from cache:", vitals.spo2);

        // Update state with all vitals from cache - NO validation filtering
        setVitalsData({
          temperature:
            vitals.temperature !== undefined ? vitals.temperature : 0,
          heartRate: vitals.heartRate !== undefined ? vitals.heartRate : 0,
          spo2: vitals.spo2 !== undefined ? vitals.spo2 : 0,
          bp: vitals.bp && vitals.bp !== "0/0" ? vitals.bp : "0/0",
          glucose: vitals.glucose || 0,
          humidity: vitals.humidity || 0,
        });
        setLastVitalsUpdate(new Date());
        setDeviceStatus("connected");

        if (vitals.heartRate > 0) {
          console.log(
            `[VITALS] ✅ Heart Rate received: ${vitals.heartRate} BPM`,
          );
        } else {
          console.log(
            "[VITALS] ⚠️ Heart Rate is 0 - waiting for valid reading",
          );
        }
        if (vitals.temperature > 0) {
          console.log(
            `[VITALS] ✅ Temperature received: ${vitals.temperature}°C`,
          );
        }
        if (vitals.spo2 > 0) {
          console.log(`[VITALS] ✅ SpO2 received: ${vitals.spo2}%`);
        }
      } else {
        console.log("[VITALS] No vitals available yet");
      }
    } catch (error) {
      console.error("[VITALS] Error fetching vitals:", error);
      setDeviceStatus("disconnected");
    }
  };

  const fetchVitalsOnce = async () => {
    setIsFetchingVitals(true);
    await fetchLatestVitals();
    setIsFetchingVitals(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (vitalsPollingInterval) {
        clearInterval(vitalsPollingInterval);
      }
      // Don't stop monitoring on unmount - keep it active for the session
    };
  }, []);

  // Persist data
  useEffect(() => {
    persistData(STORAGE_KEYS.BASIC_DATA, basicData);
  }, [basicData]);

  useEffect(() => {
    persistData(STORAGE_KEYS.MEDICAL_DATA, medicalData);
  }, [medicalData]);

  useEffect(() => {
    if (selectedDoctor)
      persistData(STORAGE_KEYS.SELECTED_DOCTOR, selectedDoctor);
  }, [selectedDoctor]);

  useEffect(() => {
    persistData(STORAGE_KEYS.VITALS_DATA, vitalsData);
  }, [vitalsData]);

  useEffect(() => {
    persistData(STORAGE_KEYS.CURRENT_STEP, currentStep);
  }, [currentStep]);
  useEffect(() => {
    return () => {
      if (vitalsPollingInterval) {
        clearInterval(vitalsPollingInterval);
        vitalsPollingInterval = null;
      }
    };
  }, []);

  const addSymptom = (selectedSymptom?: string) => {
    const symptomToAdd = selectedSymptom || symptomSearch;
    if (!symptomToAdd) {
      showToast.warning("Please select a symptom");
      return;
    }

    const isValidSymptom = availableSymptoms.some(
      (s: string) => s.toLowerCase() === symptomToAdd.toLowerCase(),
    );

    if (!isValidSymptom) {
      showToast.error("Please select a symptom from the dropdown list only");
      setSymptomSearch("");
      setShowDropdown(false);
      return;
    }

    const existingSymptom = medicalData.symptoms.find(
      (s) => s.name === symptomToAdd,
    );

    if (!existingSymptom) {
      setMedicalData({
        ...medicalData,
        symptoms: [
          ...medicalData.symptoms,
          {
            name: symptomToAdd,
            severity: selectedSymptomSeverity,
            duration: selectedSymptomDuration,
            description: selectedSymptomDescription || undefined,
          },
        ],
      });
      setSymptomSearch("");
      setShowDropdown(false);
      setSelectedSymptomSeverity(5);
      setSelectedSymptomDuration("1-2 days");
      setSelectedSymptomDescription("");
      showToast.success(`Added symptom: ${symptomToAdd}`);
    } else {
      showToast.warning("Symptom already added");
    }
  };

  const removeSymptom = (symptomName: string) => {
    setMedicalData({
      ...medicalData,
      symptoms: medicalData.symptoms.filter((s) => s.name !== symptomName),
    });
  };

  const updateSymptomSeverity = (symptomName: string, severity: number) => {
    setMedicalData({
      ...medicalData,
      symptoms: medicalData.symptoms.map((s) =>
        s.name === symptomName ? { ...s, severity } : s,
      ),
    });
  };

  const getSeverityDescription = (severity: number): string => {
    if (severity <= 3) return "Mild (हल्का) - Can ignore";
    if (severity <= 6) return "Moderate (मध्यम) - Needs attention";
    if (severity <= 8) return "Severe (गंभीर) - Needs doctor visit";
    return "Critical (अत्यंत गंभीर) - Emergency required";
  };

  const getDurationOptions = () => {
    return [
      "< 1 day",
      "1-2 days",
      "3-5 days",
      "1 week",
      "2 weeks",
      "> 1 month",
    ];
  };

  const handleBasicNext = async () => {
    if (
      !basicData.name ||
      !basicData.age ||
      !basicData.phone ||
      !basicData.village
    ) {
      showToast.error("Please fill all basic information");
      return;
    }
    if (parseInt(basicData.age) < 0 || parseInt(basicData.age) > 120) {
      showToast.error("Please enter a valid age (0-120)");
      return;
    }
    setCurrentStep("medical");
  };

  const handleMedicalNext = async () => {
    if (medicalData.symptoms.length === 0) {
      showToast.error("Please add at least one symptom");
      return;
    }
    await refetchDoctors();
    setCurrentStep("doctor");
  };

  const createPatientMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: basicData.name,
        age: parseInt(basicData.age),
        gender: basicData.gender,
        phone: basicData.phone,
        village: basicData.village,
        photo:
          basicData.photoUrl ||
          "https://cdn-icons-png.flaticon.com/512/149/149071.png",
        symptoms: medicalData.symptoms.map((s) => s.name),
        duration: medicalData.symptoms[0]?.duration || "1-2 days",
        severity: medicalData.symptoms[0]?.severity?.toString() || "5",
        voiceNotes: medicalData.additionalNotes,
        assignedDoctor: selectedDoctor,
        isEmergency: medicalData.symptoms.some((s) => s.severity >= 8),
      };
      console.log("Creating patient with payload:", payload);
      const response = await patientAPI.addPatient(payload);
      return response.data;
    },
    onSuccess: async (responseData) => {
      const newPatient = responseData?.patient;
      const patientIdValue = newPatient?._id || newPatient?.id;

      if (!patientIdValue) {
        console.error("No patient ID found:", responseData);
        showToast.error("Patient created but ID not received");
        return;
      }

      setPatientId(patientIdValue);
      showToast.success(`Patient ${basicData.name} created successfully!`);

      // Start IoT monitoring automatically
      showToast.info("Starting IoT monitoring connection...");
      await startMonitoringMutation.mutateAsync(patientIdValue);

      setCurrentStep("vitals");
      clearPersistedData();
    },
    onError: (error: any) => {
      console.error("Patient creation error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to create patient";
      showToast.error(errorMessage);
    },
  });

  const handleDoctorNext = () => {
    if (!selectedDoctor) {
      showToast.error("Please select a doctor");
      return;
    }
    createPatientMutation.mutate();
  };

  const generateReportMutation = useMutation({
    mutationFn: async () => {
      if (!patientId) throw new Error("No patient ID");

      const symptomsList = medicalData.symptoms.map((s) => s.name);
      const vitalsPayload = {
        temperature: vitalsData.temperature || 0,
        heartRate: vitalsData.heartRate || 0,
        spo2: vitalsData.spo2 || 0,
        bp: vitalsData.bp || "0/0",
        glucose: vitalsData.glucose || 0,
        humidity: (vitalsData as any).humidity || 0,
      };

      console.log("Generating report with:", {
        patientId,
        symptoms: symptomsList,
        vitals: vitalsPayload,
      });

      const response = await apiClient.post(`/patient/add-visit/${patientId}`, {
        symptoms: symptomsList,
        vitals: vitalsPayload,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || "Report generation failed");
      }
      return response.data;
    },
    onSuccess: (data) => {
      setFullReport(data.report || data);
      showToast.success("AI report generated successfully!");
      setCurrentStep("complete");

      const questions =
        data.report?.fullReport?.followUpQuestions ||
        data.fullReport?.followUpQuestions ||
        [];
      setVoiceFollowUpQuestions(questions);
      // Do NOT show the “complete” step – instead open the voice assistant
      setShowVoiceAssistant(true);

      // 🛑 STOP POLLING IMMEDIATELY
      stopPollingVitals();

      // Stop monitoring after report generation
      if (isMonitoringActive) {
        stopMonitoringMutation.mutate();
      }
    },
    onError: (error: any) => {
      console.error("Report generation error:", error);
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to generate AI report";
      showToast.error(errorMessage);
      setCurrentStep("vitals");
    },
  });

  const hasValidReport =
    fullReport && (fullReport.quickResponse || fullReport.fullReport);

  const handleVitalsNext = async () => {
    if (!patientId) {
      showToast.error("Patient ID not found. Please restart the process.");
      return;
    }

    // Validate vitals before sending
    const hasValidTemperature =
      vitalsData.temperature > 30 && vitalsData.temperature < 45;
    const hasValidHeartRate =
      vitalsData.heartRate >= 40 && vitalsData.heartRate <= 150;
    const hasValidSpO2 = vitalsData.spo2 >= 70 && vitalsData.spo2 <= 100;

    if (!hasValidTemperature && !hasValidHeartRate && !hasValidSpO2) {
      showToast.warning(
        "No valid vitals available. Please wait for device data or use mock data.",
      );
      return;
    }

    // First, finalize the vitals (store in DB)
    showToast.info("Saving vitals...");

    try {
      const token = useAuthStore.getState().token;

      // Prepare vitals payload - only include valid values
      const vitalsPayload = {
        temperature: vitalsData.temperature || 0,
        heartRate: vitalsData.heartRate || 0, // Include even if 0 or below 40
        spo2: vitalsData.spo2 || 0,
        bp: vitalsData.bp && vitalsData.bp !== "0/0" ? vitalsData.bp : null,
        glucose: vitalsData.glucose > 0 ? vitalsData.glucose : null,
        humidity: (vitalsData as any).humidity || 0,
      };

      if (hasValidTemperature) {
        vitalsPayload.temperature = vitalsData.temperature;
      }
      if (hasValidHeartRate) {
        vitalsPayload.heartRate = vitalsData.heartRate;
      }
      if (hasValidSpO2) {
        vitalsPayload.spo2 = vitalsData.spo2;
      }
      if (vitalsData.bp && vitalsData.bp !== "0/0") {
        vitalsPayload.bp = vitalsData.bp;
      }
      if (vitalsData.glucose > 0) {
        vitalsPayload.glucose = vitalsData.glucose;
      }
      if ((vitalsData as any).humidity > 0) {
        vitalsPayload.humidity = (vitalsData as any).humidity;
      }

      console.log("[FINALIZE] Sending payload:", vitalsPayload);

      console.log("[FINALIZE] Sending complete payload:", vitalsPayload);

      const finalizeResponse = await fetch(
        "http://localhost:3000/api/monitoring/finalize-vitals",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            patientId: patientId,
            sessionId: monitoringSessionId,
            vitals: vitalsPayload,
          }),
        },
      );

      const finalizeData = await finalizeResponse.json();

      if (!finalizeData.success) {
        console.error("[FINALIZE] Error response:", finalizeData);
        showToast.error(finalizeData.error || "Failed to save vitals");
        return;
      }

      showToast.success("Vitals saved successfully!");

      // Then generate AI report
      generateReportMutation.mutate();
    } catch (error) {
      console.error("Failed to finalize vitals:", error);
      showToast.error("Failed to save vitals. Please try again.");
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!validateImageFile(file)) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => setPreviewUrl(reader.result as string);
    reader.readAsDataURL(file);

    setIsUploadingImage(true);
    const uploadedUrl = await uploadImageToCloudinary(file);
    setIsUploadingImage(false);

    if (uploadedUrl) {
      setBasicData({ ...basicData, photoUrl: uploadedUrl });
    } else {
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Check device status on component mount
  useEffect(() => {
    checkDeviceStatus();
  }, []);

  const STEPS = [
    { id: "basic", title: "Basic Info", icon: User },
    { id: "medical", title: "Symptoms", icon: Stethoscope },
    { id: "doctor", title: "Assign Doctor", icon: User },
    { id: "vitals", title: "Vitals", icon: HeartPulse },
    { id: "complete", title: "Complete", icon: MapPin },
  ];

  const isStepLoading =
    createPatientMutation.isPending ||
    generateReportMutation.isPending ||
    isFetchingVitals;

  return (
    <MainLayout>
      <div className="space-y-6 max-w-5xl mx-auto pb-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate(-1)}>
              <ChevronLeft size={20} />
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">
              Add New Patient
            </h1>
          </div>

          {/* IoT Device Status Indicator */}
          <div className="flex items-center gap-3 px-4 py-2 bg-gray-100 rounded-lg">
            {deviceStatus === "connected" ? (
              <>
                <Wifi className="w-4 h-4 text-green-500" />
                <span className="text-sm text-green-700 font-medium">
                  IoT Connected
                </span>
              </>
            ) : deviceStatus === "checking" ? (
              <>
                <RefreshCw className="w-4 h-4 text-yellow-500 animate-spin" />
                <span className="text-sm text-yellow-700">
                  Checking Device...
                </span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-red-500" />
                <span className="text-sm text-red-700">IoT Disconnected</span>
              </>
            )}
          </div>
        </div>

        {/* Stepper */}
        <div className="flex items-center justify-between bg-white border rounded-lg p-4 shadow-sm">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const stepIndex = STEPS.findIndex((s) => s.id === currentStep);
            const isCompleted = index < stepIndex;
            return (
              <div
                key={step.id}
                className="flex-1 flex flex-col items-center gap-1"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? "bg-blue-500 text-white ring-4 ring-blue-100"
                      : isCompleted
                        ? "bg-green-500 text-white"
                        : "bg-gray-200 text-gray-500"
                  }`}
                >
                  <Icon size={20} />
                </div>
                <div
                  className={`text-xs font-medium ${isActive ? "text-blue-600" : "text-gray-600"}`}
                >
                  {step.title}
                </div>
                {index < STEPS.length - 1 && (
                  <div className="w-full h-0.5 bg-gray-200 mt-2">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isCompleted ? "bg-green-500 w-full" : "w-0"
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <Card className="p-8">
          {currentStep === "basic" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Step 1: Basic Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <Input
                  label="Full Name *"
                  value={basicData.name}
                  onChange={(e) =>
                    setBasicData({ ...basicData, name: e.target.value })
                  }
                  placeholder="e.g., Rajesh Kumar"
                />
                <Input
                  label="Age *"
                  type="number"
                  value={basicData.age}
                  onChange={(e) =>
                    setBasicData({ ...basicData, age: e.target.value })
                  }
                  placeholder="35"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gender *
                  </label>
                  <select
                    value={basicData.gender}
                    onChange={(e) =>
                      setBasicData({
                        ...basicData,
                        gender: e.target.value as any,
                      })
                    }
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="MALE">Male (पुरुष)</option>
                    <option value="FEMALE">Female (महिला)</option>
                    <option value="OTHER">Other (अन्य)</option>
                  </select>
                </div>
                <Input
                  label="Phone Number *"
                  type="tel"
                  value={basicData.phone}
                  onChange={(e) =>
                    setBasicData({ ...basicData, phone: e.target.value })
                  }
                  placeholder="9876543210"
                />
              </div>
              <Input
                label="Village/Town *"
                value={basicData.village}
                onChange={(e) =>
                  setBasicData({ ...basicData, village: e.target.value })
                }
                placeholder="e.g., Rajepur, Varanasi"
              />
              {/* Photo Upload */}
              <div className="">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient Photo (Optional)
                </label>
                {previewUrl || basicData.photoUrl ? (
                  <div className="relative w-32 h-32">
                    <img
                      src={previewUrl || basicData.photoUrl!}
                      alt="Preview"
                      className="w-full h-full object-cover rounded-lg border-2 border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl(null);
                        setBasicData({ ...basicData, photoUrl: null });
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                      className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-lg"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-blue-400 cursor-pointer transition-colors">
                    <Upload size={24} className="text-gray-400 mb-1" />
                    <span className="text-xs text-gray-500">Upload</span>
                    <span className="text-xs text-gray-400 mt-1">
                      (Max 5MB, JPG/PNG)
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                )}
                {isUploadingImage && <Loader size="small" className="mt-2" />}
              </div>
              <div className="flex justify-end pt-4">
                <Button onClick={handleBasicNext} size="lg">
                  Next
                </Button>
              </div>
            </div>
          )}

          {currentStep === "medical" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">
                  Step 2: Symptoms & Severity
                </h2>
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Add Symptom <span className="text-red-500">*</span>
                </label>

                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      value={symptomSearch}
                      onChange={(e) => {
                        setSymptomSearch(e.target.value);
                        setShowDropdown(true);
                      }}
                      onFocus={() => setShowDropdown(true)}
                      placeholder="Search and select a symptom from the list..."
                      className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      disabled={medicalData.symptoms.length >= 20}
                    />

                    {showDropdown &&
                      symptomSearch &&
                      filteredSymptoms.length > 0 && (
                        <div
                          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto"
                          onMouseDown={(e) => e.preventDefault()} // Prevent blur when clicking dropdown
                        >
                          {filteredSymptoms
                            .slice(0, 15)
                            .map((symptom: string) => (
                              <button
                                key={symptom}
                                type="button"
                                onClick={() => {
                                  addSymptom(symptom);
                                  setShowDropdown(false);
                                  setSymptomSearch("");
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b last:border-b-0 transition-colors flex items-center gap-3"
                              >
                                <Stethoscope
                                  size={16}
                                  className="text-blue-500 flex-shrink-0"
                                />
                                <span className="text-gray-700">{symptom}</span>
                              </button>
                            ))}
                        </div>
                      )}

                    {showDropdown &&
                      symptomSearch &&
                      filteredSymptoms.length === 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-4 text-center">
                          <p className="text-sm text-gray-500">
                            No matching symptoms found
                          </p>
                        </div>
                      )}
                  </div>

                  {/* Severity Panel - Only shows when a symptom is selected from dropdown */}
                  {symptomSearch && showDropdown && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white rounded-lg border shadow-sm">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Severity (1-10)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={selectedSymptomSeverity}
                          onChange={(e) =>
                            setSelectedSymptomSeverity(parseInt(e.target.value))
                          }
                          className="w-full"
                        />
                        <div className="text-xs text-gray-500 mt-1">
                          {getSeverityDescription(selectedSymptomSeverity)}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Duration
                        </label>
                        <select
                          value={selectedSymptomDuration}
                          onChange={(e) =>
                            setSelectedSymptomDuration(e.target.value)
                          }
                          className="w-full p-2 border rounded text-sm"
                        >
                          {getDurationOptions().map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Additional Details (Optional)
                        </label>
                        <input
                          type="text"
                          value={selectedSymptomDescription}
                          onChange={(e) =>
                            setSelectedSymptomDescription(e.target.value)
                          }
                          placeholder="e.g., worsens at night"
                          className="w-full p-2 border rounded text-sm"
                        />
                      </div>
                    </div>
                  )}

                  {symptomSearch && showDropdown && (
                    <Button
                      onClick={() => {
                        addSymptom();
                        setShowDropdown(false);
                        setSymptomSearch("");
                      }}
                      variant="outline"
                      className="w-full bg-blue-600 text-white hover:bg-blue-700 border-none"
                    >
                      + Add "{symptomSearch}" to Symptoms
                    </Button>
                  )}
                </div>

                <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
                  <AlertCircle size={12} />
                  You can only select symptoms from the dropdown list
                </div>
              </div>

              {medicalData.symptoms.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-semibold text-gray-700">
                      Added Symptoms ({medicalData.symptoms.length}/20)
                    </label>
                  </div>
                  <div className="space-y-3">
                    {medicalData.symptoms.map((symptom) => (
                      <div
                        key={symptom.name}
                        className="bg-white rounded-lg p-4 border shadow-sm"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-gray-900 text-lg">
                                {symptom.name}
                              </span>
                              <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                                {symptom.duration}
                              </span>
                            </div>
                            <div className="mt-3">
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-gray-500 font-medium">
                                  Severity:
                                </span>
                                <div className="flex-1 max-w-xs">
                                  <input
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={symptom.severity}
                                    onChange={(e) =>
                                      updateSymptomSeverity(
                                        symptom.name,
                                        parseInt(e.target.value),
                                      )
                                    }
                                    className="w-full h-1.5"
                                  />
                                </div>
                                <span className="text-sm font-bold">
                                  {symptom.severity}/10
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 mt-2">
                                {getSeverityDescription(symptom.severity)}
                              </p>
                            </div>
                            {symptom.description && (
                              <p className="text-xs text-gray-500 mt-2 bg-gray-50 p-2 rounded">
                                📝 Note: {symptom.description}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => removeSymptom(symptom.name)}
                            className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={medicalData.additionalNotes}
                  onChange={(e) =>
                    setMedicalData({
                      ...medicalData,
                      additionalNotes: e.target.value,
                    })
                  }
                  placeholder="Any other information about the patient's condition..."
                  rows={3}
                  maxLength={500}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <div className="text-right text-xs text-gray-400 mt-1">
                  {medicalData.additionalNotes.length}/500 characters
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={() => setCurrentStep("basic")}>
                  Previous
                </Button>
                <Button
                  onClick={handleMedicalNext}
                  disabled={medicalData.symptoms.length === 0}
                >
                  Next
                </Button>
              </div>
            </div>
          )}

          {currentStep === "doctor" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">
                  Step 3: Assign Doctor
                </h2>
              </div>

              {doctors.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500">No doctors available nearby</p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => refetchDoctors()}
                  >
                    Refresh
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3">
                  {doctors.map((doctor: any) => (
                    <Card
                      key={doctor._id}
                      className={`p-4 cursor-pointer transition-all ${
                        selectedDoctor === doctor._id
                          ? "ring-2 ring-blue-500 bg-blue-50"
                          : "hover:shadow-md"
                      }`}
                    >
                      <div
                        className="flex items-center gap-4"
                        onClick={() => setSelectedDoctor(doctor._id)}
                      >
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                          {doctor.profilePic ? (
                            <img
                              src={doctor.profilePic}
                              alt={doctor.name}
                              className="w-full h-full object-cover rounded-full"
                            />
                          ) : (
                            doctor.name.charAt(0)
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            {doctor.name}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {doctor.email}
                          </p>
                        </div>
                        {selectedDoctor === doctor._id && (
                          <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full" />
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button
                  variant="ghost"
                  onClick={() => setCurrentStep("medical")}
                >
                  Previous
                </Button>
                <Button
                  onClick={handleDoctorNext}
                  disabled={!selectedDoctor || createPatientMutation.isPending}
                >
                  {createPatientMutation.isPending ? (
                    <>
                      <Loader size="small" />
                      Creating Patient...
                    </>
                  ) : (
                    <>Next</>
                  )}
                </Button>
              </div>
            </div>
          )}

          {currentStep === "vitals" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">
                  Step 4: Patient Vitals (Real-time from IoT)
                </h2>
              </div>

              {/* IoT Status and Controls */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {deviceStatus === "connected" ? (
                      <Wifi className="w-5 h-5 text-green-500" />
                    ) : deviceStatus === "checking" ? (
                      <RefreshCw className="w-5 h-5 text-yellow-500 animate-spin" />
                    ) : (
                      <WifiOff className="w-5 h-5 text-red-500" />
                    )}
                    <span className="font-semibold text-gray-700">
                      IoT Device: {IOT_DEVICE_ID}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={fetchVitalsOnce}
                      disabled={isFetchingVitals || !isMonitoringActive}
                    >
                      {isFetchingVitals ? (
                        <Loader size="small" />
                      ) : (
                        <RefreshCw size={14} className="mr-1" />
                      )}
                      Fetch Now
                    </Button>

                    {/* Mock Data Button - Shows when device is disconnected or no data */}
                    {/* Mock Data Button - Only fills missing/empty values */}
                    {(deviceStatus === "disconnected" ||
                      (vitalsData.temperature === 0 &&
                        vitalsData.heartRate === 0)) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          // Only fill values that are missing (0 or "0/0")
                          const mockVitals = {
                            temperature:
                              vitalsData.temperature > 0
                                ? vitalsData.temperature
                                : 36.5 + Math.random() * 2,
                            heartRate:
                              vitalsData.heartRate > 0
                                ? vitalsData.heartRate
                                : 70 + Math.floor(Math.random() * 30),
                            spo2:
                              vitalsData.spo2 > 0
                                ? vitalsData.spo2
                                : 95 + Math.floor(Math.random() * 5),
                            bp:
                              vitalsData.bp !== "0/0" && vitalsData.bp !== "0/0"
                                ? vitalsData.bp
                                : `${110 + Math.floor(Math.random() * 20)}/${70 + Math.floor(Math.random() * 15)}`,
                            glucose:
                              vitalsData.glucose > 0
                                ? vitalsData.glucose
                                : 80 + Math.floor(Math.random() * 60),
                            humidity:
                              (vitalsData as any).humidity > 0
                                ? (vitalsData as any).humidity
                                : 40 + Math.floor(Math.random() * 30),
                          };

                          setVitalsData({
                            temperature: mockVitals.temperature,
                            heartRate: mockVitals.heartRate,
                            spo2: mockVitals.spo2,
                            bp: mockVitals.bp,
                            glucose: mockVitals.glucose,
                            humidity: mockVitals.humidity,
                          });
                          setLastVitalsUpdate(new Date());
                          setDeviceStatus("connected");
                          showToast.info(
                            "Missing vitals filled with demo data. Real values preserved.",
                          );
                        }}
                        className="bg-orange-500 text-white hover:bg-orange-600 border-none"
                      >
                        <Activity size={14} className="mr-1" />
                        Fill Missing Data
                      </Button>
                    )}
                  </div>
                </div>

                {isMonitoringActive && lastVitalsUpdate && (
                  <p className="text-xs text-gray-500">
                    Last update: {lastVitalsUpdate.toLocaleTimeString()}
                  </p>
                )}

                {!isMonitoringActive && !vitalsData.temperature && (
                  <p className="text-sm text-amber-600 mt-2">
                    Waiting for vitals from IoT device. You can use mock data
                    for testing.
                  </p>
                )}

                {deviceStatus === "disconnected" && !vitalsData.temperature && (
                  <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-700 flex items-center gap-2">
                      <AlertCircle size={16} />
                      Device not connected. Click "Use Mock Data" to continue
                      with demo data.
                    </p>
                  </div>
                )}
              </div>

              {/* Vitals Display */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {/* Temperature */}
                <div
                  className={`p-4 rounded-lg text-center transition-all ${
                    vitalsData.temperature > 0 ? "bg-red-50" : "bg-gray-50"
                  }`}
                >
                  <Thermometer
                    className={`w-8 h-8 mx-auto mb-2 ${
                      vitalsData.temperature > 0
                        ? "text-red-500"
                        : "text-gray-400"
                    }`}
                  />
                  <label className="text-xs text-gray-600 block">
                    Temperature
                  </label>
                  {vitalsData.temperature > 0 ? (
                    <p className="text-xl font-bold text-red-700">
                      {vitalsData.temperature.toFixed(1)}°C
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Waiting...</p>
                  )}
                </div>

                {/* Heart Rate */}
                <div
                  className={`p-4 rounded-lg text-center transition-all ${
                    vitalsData.heartRate > 0 ? "bg-pink-50" : "bg-gray-50"
                  }`}
                >
                  <HeartPulse
                    className={`w-8 h-8 mx-auto mb-2 ${
                      vitalsData.heartRate > 0
                        ? "text-pink-500"
                        : "text-gray-400"
                    }`}
                  />
                  <label className="text-xs text-gray-600 block">
                    Heart Rate
                  </label>
                  {vitalsData.heartRate > 0 ? (
                    <p className="text-xl font-bold text-pink-700">
                      {vitalsData.heartRate} BPM
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Waiting...</p>
                  )}
                </div>

                {/* SpO2 */}
                <div
                  className={`p-4 rounded-lg text-center transition-all ${
                    vitalsData.spo2 > 0 ? "bg-blue-50" : "bg-gray-50"
                  }`}
                >
                  <Activity
                    className={`w-8 h-8 mx-auto mb-2 ${
                      vitalsData.spo2 > 0 ? "text-blue-500" : "text-gray-400"
                    }`}
                  />
                  <label className="text-xs text-gray-600 block">SpO₂</label>
                  {vitalsData.spo2 > 0 ? (
                    <p className="text-xl font-bold text-blue-700">
                      {vitalsData.spo2}%
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Waiting...</p>
                  )}
                </div>

                {/* Blood Pressure - Only show realistic values */}
                <div
                  className={`p-4 rounded-lg text-center transition-all ${
                    vitalsData.bp !== "0/0" && vitalsData.bp !== "0/0"
                      ? "bg-purple-50"
                      : "bg-gray-50"
                  }`}
                >
                  <Wind
                    className={`w-8 h-8 mx-auto mb-2 ${
                      vitalsData.bp !== "0/0" && vitalsData.bp !== "0/0"
                        ? "text-purple-500"
                        : "text-gray-400"
                    }`}
                  />
                  <label className="text-xs text-gray-600 block">
                    Blood Pressure
                  </label>
                  {vitalsData.bp !== "0/0" && vitalsData.bp !== "0/0" ? (
                    <p className="text-xl font-bold text-purple-700">
                      {vitalsData.bp}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Not Available</p>
                  )}
                </div>

                {/* Glucose - Only show realistic values */}
                <div
                  className={`p-4 rounded-lg text-center transition-all ${
                    vitalsData.glucose > 0 ? "bg-green-50" : "bg-gray-50"
                  }`}
                >
                  <Droplet
                    className={`w-8 h-8 mx-auto mb-2 ${
                      vitalsData.glucose > 0
                        ? "text-green-500"
                        : "text-gray-400"
                    }`}
                  />
                  <label className="text-xs text-gray-600 block">Glucose</label>
                  {vitalsData.glucose > 0 ? (
                    <p className="text-xl font-bold text-green-700">
                      {vitalsData.glucose} mg/dL
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Not Available</p>
                  )}
                </div>

                {/* Humidity - Using Gauge icon for better distinction */}
                <div
                  className={`p-4 rounded-lg text-center transition-all ${
                    (vitalsData as any).humidity !== undefined &&
                    (vitalsData as any).humidity > 0
                      ? "bg-cyan-50"
                      : "bg-gray-50"
                  }`}
                >
                  <Wind
                    className={`w-8 h-8 mx-auto mb-2 ${
                      (vitalsData as any).humidity !== undefined &&
                      (vitalsData as any).humidity > 0
                        ? "text-cyan-500"
                        : "text-gray-400"
                    }`}
                  />
                  <label className="text-xs text-gray-600 block">
                    Humidity
                  </label>
                  {(vitalsData as any).humidity > 0 ? (
                    <p className="text-xl font-bold text-cyan-700">
                      {(vitalsData as any).humidity}%
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">Waiting...</p>
                  )}
                </div>
              </div>
              {/* Instruction for patient */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800 flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>For accurate readings:</strong> Please place your
                    finger on the MAX30102 sensor and wait for stable readings.
                    The device will automatically detect your pulse and oxygen
                    levels.
                  </span>
                </p>
              </div>

              {/* Show warning if using mock data */}
              {vitalsData.temperature > 0 &&
                deviceStatus === "connected" &&
                lastVitalsUpdate && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs text-blue-700 flex items-center gap-2">
                      <Activity size={14} />
                      Using live data from IoT device. Last updated:{" "}
                      {lastVitalsUpdate.toLocaleTimeString()}
                    </p>
                  </div>
                )}

              {vitalsData.temperature > 0 && !isMonitoringActive && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                  <p className="text-xs text-orange-700 flex items-center gap-2">
                    <AlertCircle size={14} />
                    Using mock data for demonstration. In production, this would
                    come from the IoT device.
                  </p>
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button
                  variant="ghost"
                  onClick={() => setCurrentStep("doctor")}
                  disabled={generateReportMutation.isPending}
                >
                  Previous
                </Button>
                <Button
                  variant="primary"
                  onClick={handleVitalsNext}
                  disabled={
                    generateReportMutation.isPending ||
                    !patientId ||
                    !vitalsData.temperature ||
                    vitalsData.temperature === 0
                  }
                >
                  {generateReportMutation.isPending ? (
                    <>
                      <Loader size="small" />
                      Generating AI Report...
                    </>
                  ) : (
                    <>Complete Registration</>
                  )}
                </Button>
              </div>
            </div>
          )}

          {!showVoiceAssistant &&
            currentStep === "complete" &&
            hasValidReport && (
              <div className="space-y-6 text-center">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-8">
                  <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <HeartPulse className="w-10 h-10 text-white" />
                  </div>
                  <h2 className="text-3xl font-bold text-green-800 mb-4">
                    Patient Registration Complete! 🎉
                  </h2>
                  <p className="text-lg text-green-700 mb-8">
                    AI Report generated successfully. Doctor has been notified.
                  </p>

                  {/* Display Report Data */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 max-w-3xl mx-auto">
                    <div className="bg-white p-4 rounded-lg shadow">
                      <h3 className="font-semibold text-gray-900 mb-2">
                        Primary Diagnosis
                      </h3>
                      <p className="text-2xl font-bold text-blue-600">
                        {fullReport.quickResponse?.disease ||
                          fullReport.fullReport?.disease ||
                          "Analysis Complete"}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Confidence:{" "}
                        {fullReport.quickResponse?.confidence ||
                          fullReport.fullReport?.confidence ||
                          0}
                        %
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-lg shadow">
                      <h3 className="font-semibold text-gray-900 mb-2">
                        Risk Level
                      </h3>
                      <span
                        className={`px-4 py-2 rounded-full text-sm font-bold inline-block ${
                          (fullReport.quickResponse?.riskLevel ||
                            fullReport.fullReport?.riskLevel) === "HIGH"
                            ? "bg-red-100 text-red-800"
                            : (fullReport.quickResponse?.riskLevel ||
                                  fullReport.fullReport?.riskLevel) === "MEDIUM"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-green-100 text-green-800"
                        }`}
                      >
                        {fullReport.quickResponse?.riskLevel ||
                          fullReport.fullReport?.riskLevel ||
                          "UNKNOWN"}
                      </span>
                    </div>
                  </div>

                  {/* Display Recommendations */}
                  {(fullReport.fullReport?.medicines?.length > 0 ||
                    fullReport.fullReport?.advice?.length > 0 ||
                    fullReport.fullReport?.diet?.length > 0) && (
                    <div className="bg-white rounded-lg p-6 mb-8 text-left max-w-3xl mx-auto">
                      <h3 className="font-bold text-gray-900 mb-3">
                        Recommendations
                      </h3>

                      {fullReport.fullReport?.medicines?.length > 0 && (
                        <div className="mb-4">
                          <p className="font-semibold text-blue-600 mb-2">
                            Medicines:
                          </p>
                          <ul className="list-disc list-inside space-y-1">
                            {fullReport.fullReport.medicines.map(
                              (med: string, idx: number) => (
                                <li key={idx} className="text-gray-700">
                                  {med}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                      )}

                      {fullReport.fullReport?.diet?.length > 0 && (
                        <div className="mb-4">
                          <p className="font-semibold text-green-600 mb-2">
                            Diet Plan:
                          </p>
                          <ul className="list-disc list-inside space-y-1">
                            {fullReport.fullReport.diet.map(
                              (item: string, idx: number) => (
                                <li key={idx} className="text-gray-700">
                                  {item}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                      )}

                      {fullReport.fullReport?.advice?.length > 0 && (
                        <div>
                          <p className="font-semibold text-purple-600 mb-2">
                            Advice:
                          </p>
                          <ul className="list-disc list-inside space-y-1">
                            {fullReport.fullReport.advice.map(
                              (item: string, idx: number) => (
                                <li key={idx} className="text-gray-700">
                                  {item}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <Button
                    size="lg"
                    className="bg-[#613AF5] p-2 text-white hover:bg-[#613AF5]/90 cursor-pointer border-none rounded-xl"
                    onClick={() => {
                      // Set flag to trigger voice assistant on patient detail page
                      localStorage.setItem(
                        "triggerVoiceAssistant",
                        JSON.stringify({ patientId, trigger: true }),
                      );
                      navigate(`/operator/patient/${patientId}`);
                    }}
                  >
                    View Patient Dashboard
                  </Button>
                </div>
              </div>
            )}

          {currentStep === "complete" && !hasValidReport && (
            <div className="text-center py-12">
              <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Report Generation Failed
              </h2>
              <p className="text-gray-600 mb-6">
                Unable to generate AI report. Please try again.
              </p>
              <Button onClick={() => setCurrentStep("vitals")}>
                Go Back to Vitals
              </Button>
            </div>
          )}
        </Card>
        {showVoiceAssistant && patientId && fullReport && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1100]">
            <div className="relative">
              <VoiceAssistant
                patientId={patientId}
                latestReport={{
                  disease:
                    fullReport?.quickResponse?.disease ||
                    fullReport?.fullReport?.disease,
                  riskLevel:
                    fullReport?.quickResponse?.riskLevel ||
                    fullReport?.fullReport?.riskLevel,
                  explanation:
                    fullReport?.quickResponse?.explanation ||
                    fullReport?.fullReport?.explanation,
                  medicines: fullReport?.fullReport?.medicines || [],
                  diet: fullReport?.fullReport?.diet || [],
                  advice: fullReport?.fullReport?.advice || [],
                  followUpDays: fullReport?.fullReport?.followUpDays,
                }}
                followUpQuestions={voiceFollowUpQuestions}
                triggerImmediately={true}
                onClose={() => {
                  setShowVoiceAssistant(false);
                  navigate(`/operator/patient/${patientId}`);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};
