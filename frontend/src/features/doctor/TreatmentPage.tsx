import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { doctorAPI } from "../../api/doctor";
import { MainLayout } from "../../layouts/MainLayout";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Loader } from "../../components/Loader";
import { AIReportCard } from "../ai/AIReportCard";
import { showToast } from "../../utils/toastConfig";
import { formatDate } from "../../utils/formatting";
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
} from "lucide-react";

interface TreatmentPageProps {}

export const TreatmentPage: React.FC<TreatmentPageProps> = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: patient,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["doctor-patient", patientId],
    queryFn: async () => {
      const res = await doctorAPI.getPatient(patientId!);
      return res.data.patient;
    },
    enabled: !!patientId,
  });

  // Form state for treatment update
  const [medicines, setMedicines] = useState<string[]>([]);
  const [diet, setDiet] = useState<string[]>([]);
  const [advice, setAdvice] = useState<string[]>([]);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [status, setStatus] = useState("");

  // Load current recommendations into form
  useEffect(() => {
    if (patient) {
      setMedicines(patient.recommendations?.medicines || []);
      setDiet(patient.recommendations?.diet || []);
      setAdvice(patient.recommendations?.advice || []);
      setDoctorNotes(patient.doctorNotes || "");
      setStatus(patient.status || "");
    }
  }, [patient]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => doctorAPI.updatePatient(patientId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["doctor-patient", patientId],
      });
      showToast.success("Treatment updated successfully");
    },
    onError: (err: any) => {
      showToast.error(err.response?.data?.error || "Update failed");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      medicines,
      diet,
      advice,
      doctorNotes,
      status,
    });
  };

  const addItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    value: string,
  ) => {
    if (value.trim() && !list.includes(value.trim())) {
      setList([...list, value.trim()]);
    }
  };
  const removeItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    item: string,
  ) => {
    setList(list.filter((i) => i !== item));
  };

  if (isLoading)
    return (
      <MainLayout>
        <Loader fullScreen text="Loading patient details..." />
      </MainLayout>
    );
  if (error || !patient)
    return (
      <MainLayout>
        <div className="p-8 text-center text-red-600">
          Patient not found or access denied
        </div>
      </MainLayout>
    );

  const latestVisit = patient.history?.[patient.history.length - 1];

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto space-y-6 p-4 md:p-6">
        {/* Header with back button */}
        <Button variant="ghost" onClick={() => navigate("/doctor")}>
          ← Back to Dashboard
        </Button>

        {/* Patient Info Card */}
        <Card>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {patient.name}
              </h1>
              <div className="flex flex-wrap gap-4 mt-2 text-gray-600 text-sm">
                <div className="flex items-center gap-1">
                  <Calendar size={14} />
                  {patient.age} years
                </div>
                <div className="flex items-center gap-1">
                  <User size={14} />
                  {patient.gender}
                </div>
                <div className="flex items-center gap-1">
                  <Phone size={14} />
                  {patient.phone}
                </div>
                <div className="flex items-center gap-1">
                  <MapPin size={14} />
                  {patient.village}
                </div>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                patient.isEmergency
                  ? "bg-red-100 text-red-800"
                  : patient.status === "IN_PROGRESS"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-green-100 text-green-800"
              }`}
            >
              {patient.isEmergency ? "EMERGENCY" : patient.status}
            </span>
          </div>
        </Card>

        {/* Current Vitals (from last visit) */}
        {patient.vitals &&
          Object.keys(patient.vitals).some((k) => patient.vitals[k]) && (
            <Card>
              <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <HeartPulse size={20} />
                Latest Vitals
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {patient.vitals.temperature && (
                  <VitalBadge
                    label="Temp"
                    value={`${patient.vitals.temperature}°C`}
                    color="red"
                  />
                )}
                {patient.vitals.heartRate && (
                  <VitalBadge
                    label="Heart Rate"
                    value={`${patient.vitals.heartRate} bpm`}
                    color="pink"
                  />
                )}
                {patient.vitals.spo2 && (
                  <VitalBadge
                    label="SpO₂"
                    value={`${patient.vitals.spo2}%`}
                    color="blue"
                  />
                )}
                {patient.vitals.bp && patient.vitals.bp !== "0/0" && (
                  <VitalBadge
                    label="BP"
                    value={patient.vitals.bp}
                    color="purple"
                  />
                )}
                {patient.vitals.glucose && (
                  <VitalBadge
                    label="Glucose"
                    value={`${patient.vitals.glucose} mg/dL`}
                    color="green"
                  />
                )}
              </div>
            </Card>
          )}

        {/* AI Report (latest visit) */}
        {latestVisit?.aiAnalysis && (
          <div>
            <h2 className="text-xl font-bold mb-3">
              AI Diagnosis (latest visit)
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
                  mlPrediction: latestVisit.aiAnalysis.disease,
                  mlSeverity: latestVisit.aiAnalysis.riskScore,
                  symptoms: latestVisit.symptoms,
                  vitals: latestVisit.vitals,
                },
              }}
            />
          </div>
        )}

        {/* Voice Notes (if any) */}
        {patient.voiceNotes && (
          <Card title="Voice Consultation Notes">
            <div className="bg-gray-50 p-4 rounded-lg text-gray-700 whitespace-pre-wrap">
              {patient.voiceNotes}
            </div>
          </Card>
        )}

        {/* Treatment Update Form */}
        <Card>
          <h2 className="text-xl font-bold mb-4">Update Treatment Plan</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Medicines */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Medicines
              </label>
              <div className="flex gap-2 mb-2">
                <Input
                  placeholder="Medicine name + dosage"
                  id="new-medicine"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const input = e.currentTarget;
                      addItem(medicines, setMedicines, input.value);
                      input.value = "";
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={(e) => {
                    const input = document.getElementById(
                      "new-medicine",
                    ) as HTMLInputElement;
                    addItem(medicines, setMedicines, input.value);
                    input.value = "";
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {medicines.map((m) => (
                  <span
                    key={m}
                    className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm flex items-center gap-1"
                  >
                    {m}
                    <button
                      type="button"
                      onClick={() => removeItem(medicines, setMedicines, m)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Diet */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Diet Recommendations
              </label>
              <div className="flex gap-2 mb-2">
                <Input
                  id="new-diet"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const inp = e.currentTarget;
                      addItem(diet, setDiet, inp.value);
                      inp.value = "";
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const inp = document.getElementById(
                      "new-diet",
                    ) as HTMLInputElement;
                    addItem(diet, setDiet, inp.value);
                    inp.value = "";
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {diet.map((d) => (
                  <span
                    key={d}
                    className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm flex items-center gap-1"
                  >
                    {d}
                    <button
                      type="button"
                      onClick={() => removeItem(diet, setDiet, d)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Advice */}
            <div>
              <label className="block text-sm font-medium mb-1">Advice</label>
              <div className="flex gap-2 mb-2">
                <Input
                  id="new-advice"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const inp = e.currentTarget;
                      addItem(advice, setAdvice, inp.value);
                      inp.value = "";
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const inp = document.getElementById(
                      "new-advice",
                    ) as HTMLInputElement;
                    addItem(advice, setAdvice, inp.value);
                    inp.value = "";
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {advice.map((a) => (
                  <span
                    key={a}
                    className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-sm flex items-center gap-1"
                  >
                    {a}
                    <button
                      type="button"
                      onClick={() => removeItem(advice, setAdvice, a)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Doctor Notes */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Doctor Notes (private)
              </label>
              <textarea
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded-lg p-2"
                placeholder="Additional notes (not shown to patient)"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Patient Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2"
              >
                <option value="NEW">New</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            <div className="flex gap-4">
              <Button type="submit" isLoading={updateMutation.isPending}>
                Save Treatment
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/doctor")}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>

        {/* Visit History */}
        {patient.history && patient.history.length > 0 && (
          <Card title="Visit History">
            <div className="space-y-4">
              {patient.history
                .slice()
                .reverse()
                .map((visit, idx) => (
                  <div
                    key={idx}
                    className="border-b border-gray-100 pb-3 last:border-0"
                  >
                    <div className="flex justify-between text-sm text-gray-500 mb-1">
                      <span>Visit #{patient.history.length - idx}</span>
                      <span>{formatDate(visit.visitDate)}</span>
                    </div>
                    <div className="text-sm">
                      <span className="font-medium">Disease:</span>{" "}
                      {visit.aiAnalysis?.disease || "N/A"}
                      <br />
                      <span className="font-medium">Symptoms:</span>{" "}
                      {visit.symptoms?.join(", ")}
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

const VitalBadge: React.FC<{ label: string; value: string; color: string }> = ({
  label,
  value,
  color,
}) => {
  const colorClasses = {
    red: "bg-red-50 text-red-700",
    pink: "bg-pink-50 text-pink-700",
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-purple-50 text-purple-700",
    green: "bg-green-50 text-green-700",
  };
  return (
    <div
      className={`${colorClasses[color as keyof typeof colorClasses]} p-3 rounded-lg text-center`}
    >
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
};
