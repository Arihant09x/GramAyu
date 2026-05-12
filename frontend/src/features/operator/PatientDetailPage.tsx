import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MainLayout } from "../../layouts/MainLayout";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { usePatient, useAddVisit } from "../../hooks/useApi";
import { VitalsPanel } from "../vitals/VitalsPanel";
import { AIReportCard } from "../ai/AIReportCard";
import VoiceAssistant from "../../components/VoiceAssistant";
import { MeetingScheduler } from "../../components/MeetingScheduler";
import { MeetingJoinButton } from "../../components/MeetingJoinButton";
import { meetingAPI } from "../../api/meeting";
import { formatDate } from "../../utils/formatting";
import { Loader } from "../../components/Loader";
import {
  User,
  Phone,
  MapPin,
  Calendar,
  Activity,
  AlertCircle,
  History,
  Stethoscope,
  FileText,
  Clock,
  HeartPulse,
  Thermometer,
  Droplet,
  Wind,
  CheckCircle,
  Mail,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";

export const PatientDetailPage: React.FC = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const [authChecked, setAuthChecked] = useState(false);

  // State for form
  const [showAddVisitForm, setShowAddVisitForm] = useState(false);
  const [symptomInput, setSymptomInput] = useState("");
  const [symptomTags, setSymptomTags] = useState<string[]>([]);
  const [isFetchingVitals, setIsFetchingVitals] = useState(false);
  const [error, setError] = useState("");

  // Voice Assistant State
  const [triggerVoiceAssistant, setTriggerVoiceAssistant] = useState(false);
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);

  // Meeting State
  const [currentMeeting, setCurrentMeeting] = useState<any>(null);
  const [isFetchingMeeting, setIsFetchingMeeting] = useState(false);

  // Check for voice assistant trigger flag on mount
  useEffect(() => {
    const triggerFlag = localStorage.getItem("triggerVoiceAssistant");
    if (triggerFlag) {
      try {
        const { trigger } = JSON.parse(triggerFlag);
        if (trigger) {
          setTriggerVoiceAssistant(true);
          setShowVoiceAssistant(true);
          localStorage.removeItem("triggerVoiceAssistant");
        }
      } catch (error) {
        console.error("Error parsing voice assistant flag:", error);
        localStorage.removeItem("triggerVoiceAssistant");
      }
    }
  }, []);

  // Check auth and restore token if needed
  useEffect(() => {
    const checkAndRestoreAuth = () => {
      try {
        const storedAuth = localStorage.getItem("auth-storage");
        if (storedAuth) {
          const authData = JSON.parse(storedAuth);
          const hasToken = !!authData?.state?.token;
          const userRole = authData?.state?.user?.role;

          console.log("Auth check:", {
            hasToken,
            userRole,
            currentToken: !!token,
          });

          if (hasToken && !token) {
            useAuthStore.setState({
              token: authData.state.token,
              user: authData.state.user,
              isAuthenticated: true,
            });
          }

          if (userRole !== "OPERATOR" && userRole !== "ADMIN") {
            console.log("Invalid role for patient page");
            navigate("/unauthorized");
            return;
          }

          setAuthChecked(true);
        } else {
          console.log("No auth storage found");
          setAuthChecked(true);
        }
      } catch (error) {
        console.error("Auth check error:", error);
        setAuthChecked(true);
      }
    };

    checkAndRestoreAuth();
  }, [navigate, token]);

  // Fetch meeting data when patient changes
  useEffect(() => {
    if (!patientId) return;

    const fetchMeeting = async () => {
      try {
        setIsFetchingMeeting(true);
        const response = await meetingAPI.getByPatient(patientId);
        if (response.success && response.meeting) {
          setCurrentMeeting(response.meeting);
        }
      } catch (error) {
        console.error("Error fetching meeting:", error);
      } finally {
        setIsFetchingMeeting(false);
      }
    };

    fetchMeeting();
  }, [patientId]);

  // Hooks
  const {
    data: patient,
    isLoading: patientLoading,
    refetch: refetchPatient,
  } = usePatient(patientId || "");

  const { mutate: addVisit, isPending: isAddingVisit } = useAddVisit();

  const handleAddSymptomTag = () => {
    if (symptomInput.trim() && !symptomTags.includes(symptomInput.trim())) {
      setSymptomTags([...symptomTags, symptomInput.trim()]);
      setSymptomInput("");
    }
  };

  const handleRemoveSymptomTag = (symptom: string) => {
    setSymptomTags(symptomTags.filter((s) => s !== symptom));
  };

  const handleAddVisit = () => {
    if (symptomTags.length === 0) {
      setError("Please add at least one symptom");
      return;
    }

    if (!patientId) {
      setError("Patient ID not found");
      return;
    }

    setIsFetchingVitals(true);

    addVisit(
      {
        patientId,
        symptoms: symptomTags,
      },
      {
        onSuccess: () => {
          setSymptomTags([]);
          setShowAddVisitForm(false);
          setError("");
          setIsFetchingVitals(false);

          // Trigger voice assistant on successful visit
          setTriggerVoiceAssistant(true);
          setShowVoiceAssistant(true);

          refetchPatient();
        },
        onError: (err: any) => {
          setError(err.message || "Failed to add visit");
          setIsFetchingVitals(false);
        },
      },
    );
  };

  // Loading state
  if (patientLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader size="large" text="Loading patient dashboard..." />
        </div>
      </MainLayout>
    );
  }

  if (!authChecked) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader size="large" text="Verifying access..." />
        </div>
      </MainLayout>
    );
  }

  // Error state
  if (!patient) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <AlertCircle className="w-16 h-16 text-red-400 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-600">
            Unable to Load Patient
          </h2>
          <p className="text-gray-500 mt-2 mb-6">
            The patient information could not be loaded.
          </p>
          <div className="flex gap-4">
            <Button onClick={() => window.location.reload()}>Try Again</Button>
            <Button
              variant="ghost"
              onClick={() => navigate("/operator/patients")}
            >
              Back to Patients
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const latestVisit = patient.history?.[patient.history.length - 1];
  const getStatusColor = () => {
    if (patient.isEmergency) return "bg-red-100 text-red-800 border-red-200";
    if (patient.status === "NEW")
      return "bg-blue-100 text-blue-800 border-blue-200";
    if (patient.status === "IN_PROGRESS")
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    return "bg-green-100 text-green-800 border-green-200";
  };

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto space-y-6 p-4 md:p-6">
        {/* Back button */}
        <Button
          variant="secondary"
          onClick={() => navigate("/operator/patients")}
          className="mb- p-2 rounded-lg hover:cursor-pointer transition-colors"
        >
          ← Back to Patients
        </Button>

        {/* Header with Patient Info */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                  {patient.name}
                </h1>
                <div className="flex flex-wrap gap-4 text-sm text-blue-100">
                  <div className="flex items-center gap-1">
                    <Calendar size={14} />
                    <span>{patient.age} years</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <User size={14} />
                    <span>{patient.gender}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Phone size={14} />
                    <span>{patient.phone}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin size={14} />
                    <span>{patient.village}</span>
                  </div>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold border ${getStatusColor()}`}
              >
                {patient.isEmergency ? "EMERGENCY" : patient.status}
              </span>
            </div>
          </div>
        </div>

        {/* Vitals Panel - Manual fetch */}
        <VitalsPanel patientId={patientId!} />

        {/* Current Vitals Display from patient data */}
        {patient.vitals && Object.keys(patient.vitals).length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <HeartPulse size={20} className="text-blue-600" />
              Last Recorded Vitals
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-red-50 p-4 rounded-lg text-center">
                <Thermometer className="w-6 h-6 text-red-500 mx-auto mb-2" />
                <label className="text-xs text-gray-600 block">
                  Temperature
                </label>
                <p className="text-xl font-bold text-red-700">
                  {patient.vitals.temperature || "--"}°C
                </p>
              </div>
              <div className="bg-pink-50 p-4 rounded-lg text-center">
                <HeartPulse className="w-6 h-6 text-pink-500 mx-auto mb-2" />
                <label className="text-xs text-gray-600 block">
                  Heart Rate
                </label>
                <p className="text-xl font-bold text-pink-700">
                  {patient.vitals.heartRate || "--"} BPM
                </p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <Activity className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                <label className="text-xs text-gray-600 block">SpO₂</label>
                <p className="text-xl font-bold text-blue-700">
                  {patient.vitals.spo2 || "--"}%
                </p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg text-center">
                <Wind className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                <label className="text-xs text-gray-600 block">
                  Blood Pressure
                </label>
                <p className="text-xl font-bold text-purple-700">
                  {patient.vitals.bp || "--"}
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg text-center">
                <Droplet className="w-6 h-6 text-green-500 mx-auto mb-2" />
                <label className="text-xs text-gray-600 block">Glucose</label>
                <p className="text-xl font-bold text-green-700">
                  {patient.vitals.glucose || "--"} mg/dL
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Add Visit Section */}
        {!showAddVisitForm ? (
          <Button
            onClick={() => setShowAddVisitForm(true)}
            className="w-full md:w-auto"
          >
            <Stethoscope size={18} className="mr-2" />
            Add New Visit
          </Button>
        ) : (
          <Card className="border-2 border-blue-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FileText size={20} className="text-blue-600" />
                New Visit Report
              </h3>
              <button
                onClick={() => {
                  setShowAddVisitForm(false);
                  setError("");
                  setSymptomTags([]);
                  setSymptomInput("");
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {error && (
                <div className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg flex items-start gap-2">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Symptoms Input with Tags */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Symptoms <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={symptomInput}
                    onChange={(e) => setSymptomInput(e.target.value)}
                    onKeyPress={(e) =>
                      e.key === "Enter" && handleAddSymptomTag()
                    }
                    placeholder="e.g., fever, headache, cough"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isAddingVisit || isFetchingVitals}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddSymptomTag}
                    disabled={
                      !symptomInput.trim() || isAddingVisit || isFetchingVitals
                    }
                  >
                    Add
                  </Button>
                </div>

                {symptomTags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {symptomTags.map((symptom) => (
                      <span
                        key={symptom}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        {symptom}
                        <button
                          type="button"
                          onClick={() => handleRemoveSymptomTag(symptom)}
                          className="hover:text-blue-600 ml-1"
                          disabled={isAddingVisit || isFetchingVitals}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Info Box */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-800 flex items-center gap-2">
                  <AlertCircle size={14} />
                  Click "Generate AI Report" to fetch latest vitals and create
                  report
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={handleAddVisit}
                  isLoading={isAddingVisit || isFetchingVitals}
                  disabled={symptomTags.length === 0}
                  className="flex-1"
                >
                  {isFetchingVitals
                    ? "Fetching Vitals..."
                    : isAddingVisit
                      ? "Generating AI Report..."
                      : "Generate AI Report"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAddVisitForm(false);
                    setError("");
                    setSymptomTags([]);
                  }}
                  disabled={isAddingVisit || isFetchingVitals}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Latest AI Report */}
        {latestVisit?.aiAnalysis && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Activity size={20} className="text-green-600" />
              Latest AI Report
              <span className="text-xs text-gray-500 font-normal ml-2">
                {formatDate(latestVisit.visitDate)}
              </span>
            </h2>
            <AIReportCard
              report={{
                quickResponse: {
                  disease: latestVisit.aiAnalysis.disease,
                  riskLevel: latestVisit.aiAnalysis.riskLevel,
                  confidence: latestVisit.aiAnalysis.confidence,
                  emergency: latestVisit.recommendations?.emergency || false,
                  doctorRequired:
                    latestVisit.recommendations?.doctorRequired || false,
                  explanation: latestVisit.aiAnalysis.explanation,
                },
                fullReport: {
                  medicines: latestVisit.recommendations?.medicines || [],
                  diet: latestVisit.recommendations?.diet || [],
                  advice: latestVisit.recommendations?.advice || [],
                  followUpQuestions:
                    latestVisit.recommendations?.followUpQuestions || [],
                },
                diagnostic: {
                  mlPrediction:
                    latestVisit.aiAnalysis.mlDisease ||
                    latestVisit.aiAnalysis.disease,
                  mlSeverity: latestVisit.aiAnalysis.riskScore,
                  symptoms: latestVisit.symptoms,
                  vitals: latestVisit.vitals,
                },
              }}
            />
          </div>
        )}

        {/* Teleconsultation Section */}
        {latestVisit?.aiAnalysis && (
          <>
            {/* Show MeetingScheduler if risk is MEDIUM/HIGH and no active meeting */}
            {["MEDIUM", "HIGH"].includes(latestVisit.aiAnalysis.riskLevel) &&
              (!currentMeeting ||
                !["PENDING", "SCHEDULED", "RESCHEDULED"].includes(
                  currentMeeting.status,
                )) && (
                <Card className="bg-blue-50 border-blue-200">
                  <MeetingScheduler
                    patientId={patientId || ""}
                    doctorId={patient.assignedDoctor?._id || ""}
                    onProposalSuccess={() => {
                      // Refetch meeting after proposal
                      if (patientId) {
                        meetingAPI.getByPatient(patientId).then((response) => {
                          if (response.success && response.meeting) {
                            setCurrentMeeting(response.meeting);
                          }
                        });
                      }
                    }}
                  />
                </Card>
              )}

            {/* Show MeetingJoinButton if there's an active meeting */}
            {currentMeeting &&
              ["SCHEDULED", "RESCHEDULED"].includes(currentMeeting.status) && (
                <MeetingJoinButton
                  meeting={currentMeeting}
                  userRole="OPERATOR"
                />
              )}
          </>
        )}

        {/* Visit History */}
        {patient.history && patient.history.length > 0 && (
          <Card>
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
              <History size={20} className="text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Visit History
              </h2>
              <span className="ml-auto text-sm text-gray-500">
                {patient.history.length}{" "}
                {patient.history.length === 1 ? "visit" : "visits"}
              </span>
            </div>

            {/* Assigned Doctor Information */}
            {patient.assignedDoctor && (
              <Card>
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                  <User size={20} className="text-purple-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    Assigned Doctor
                  </h2>
                </div>

                <div className="flex items-start gap-4">
                  {/* Doctor Avatar */}
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-md">
                      {patient.assignedDoctor.profilePic ? (
                        <img
                          src={patient.assignedDoctor.profilePic}
                          alt={patient.assignedDoctor.name}
                          className="w-16 h-16 rounded-full object-cover border-2 border-purple-200 shadow-md"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-md">
                          {patient.assignedDoctor.name
                            ?.charAt(0)
                            .toUpperCase() || "D"}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Doctor Details */}
                  <div className="flex-1 space-y-2">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        {patient.assignedDoctor.name}
                      </h3>
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>
                        {patient.assignedDoctor.role || "Doctor"}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail size={14} className="text-gray-400" />
                        <span className="text-gray-600">
                          {patient.assignedDoctor.email}
                        </span>
                      </div>
                      {/* Add phone if available in your schema */}
                      {patient.assignedDoctor.phone && (
                        <div className="flex items-center gap-2 text-sm">
                          <Phone size={14} className="text-gray-400" />
                          <span className="text-gray-600">
                            {patient.assignedDoctor.phone}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Badge for Assignment Status */}
                    <div className="pt-2">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        <CheckCircle size={12} />
                        Currently Assigned
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* If no doctor assigned */}
            {!patient.assignedDoctor && (
              <Card>
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                  <User size={20} className="text-orange-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    Assigned Doctor
                  </h2>
                </div>

                <div className="text-center py-6">
                  <User size={48} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500">No doctor assigned yet</p>
                  <p className="text-sm text-gray-400 mt-1">
                    A doctor will be assigned during patient registration
                  </p>
                </div>
              </Card>
            )}

            <div className="space-y-3">
              {patient.history
                .slice()
                .reverse()
                .map((visit, idx) => (
                  <div
                    key={idx}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">
                          Visit #{patient.history.length - idx}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatDate(visit.visitDate)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mt-3">
                      <div>
                        <span className="text-gray-500">Disease:</span>
                        <p className="font-semibold text-gray-900">
                          {visit.aiAnalysis?.disease || "N/A"}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-500">Risk Level:</span>
                        <p>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                              visit.aiAnalysis?.riskLevel === "HIGH"
                                ? "bg-red-100 text-red-700"
                                : visit.aiAnalysis?.riskLevel === "MEDIUM"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-green-100 text-green-700"
                            }`}
                          >
                            {visit.aiAnalysis?.riskLevel || "UNKNOWN"}
                          </span>
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <span className="text-gray-500">Symptoms:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {visit.symptoms?.map((symptom, i) => (
                            <span
                              key={i}
                              className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded"
                            >
                              {symptom}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        )}

        {/* Voice Consultation Notes */}
        {patient.voiceNotes && patient.voiceNotes.length > 0 && (
          <Card className="bg-purple-50 border-purple-200">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-purple-200">
              <HeartPulse size={20} className="text-purple-600" />
              <h2 className="text-lg font-semibold text-purple-900">
                Voice Consultation Notes
              </h2>
              <span className="ml-auto text-xs text-purple-700 font-medium">
                {patient.voiceNotes.length} session(s)
              </span>
            </div>
            <div className="space-y-3">
              {patient.voiceNotes.map((note: any, idx: number) => (
                <div
                  key={idx}
                  className="bg-white p-3 rounded-lg border border-purple-100 text-sm"
                >
                  <p className="text-xs text-gray-500 mb-2">
                    {typeof note.timestamp === "string"
                      ? new Date(note.timestamp).toLocaleString()
                      : "Recent"}
                  </p>
                  <p className="text-gray-800">
                    {note.summary || note.text || note}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Voice Assistant */}
        {showVoiceAssistant && patientId && (
          <VoiceAssistant
            patientId={patientId}
            latestReport={{
              disease: patient.aiAnalysis?.disease,
              riskLevel: patient.aiAnalysis?.riskLevel,
              explanation: patient.aiAnalysis?.explanation,
              medicines: patient.recommendations?.medicines || [],
              diet: patient.recommendations?.diet || [],
              advice: patient.recommendations?.advice || [],
              followUpDays: patient.recommendations?.followUpDays,
            }}
            triggerImmediately={triggerVoiceAssistant}
            onClose={() => {
              setShowVoiceAssistant(false);
              setTriggerVoiceAssistant(false);
            }}
          />
        )}
      </div>
    </MainLayout>
  );
};
