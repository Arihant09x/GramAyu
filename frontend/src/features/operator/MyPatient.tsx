import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { patientAPI } from "../../api/patient";
import { showToast } from "../../utils/toastConfig";
import { Loader } from "../../components/Loader";
import PatientCard from "./PatientCard";
import PatientDetailModal from "./PatientDetailModal";
import { Users, AlertCircle, CheckCircle2 } from "lucide-react";
import { MainLayout } from "../../layouts/MainLayout";
import { useNavigate } from "react-router-dom";

interface Patient {
  _id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  village: string;
  photo: string;
  status: string;
  isEmergency: boolean;
  symptoms: string[];
  vitals: {
    temperature: number;
    spo2: number;
    heartRate: number;
    bp: string;
    glucose: number;
  };
  aiAnalysis: {
    disease: string;
    confidence: number;
    riskScore: number;
    riskLevel: string;
  };
  assignedDoctor: {
    _id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export const MyPatient: React.FC = () => {
  const navigate = useNavigate(); // Add this
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  // ─── TanStack Query ────────────────────────────────────────────────────────
  // Backend returns: { success: true, patients: [...] }
  const { data: patients = [], isLoading } = useQuery<Patient[]>({
    queryKey: ["my-patients"],
    queryFn: async () => {
      try {
        const response = await patientAPI.getMyPatients();
        const raw = response.data;

        // ✅ { success: true, patients: [...] }  ← your backend
        const list: Patient[] =
          raw?.patients ?? // { success, patients }
          raw?.data?.patients ?? // { data: { patients } } fallback
          raw?.data ?? // { data: [...] }        fallback
          [];

        if (!Array.isArray(list)) {
          console.error("Unexpected my-patients response shape:", raw);
          return [];
        }

        return list;
      } catch (err) {
        showToast.error("Failed to load your patients");
        return [];
      }
    },
    staleTime: Infinity, // never re-fetch in background
    refetchOnWindowFocus: false, // tab switch won't trigger fetch
    refetchOnMount: false, // navigating back uses cache
    refetchOnReconnect: false,
    retry: 1,
  });

  // ─── Filter ────────────────────────────────────────────────────────────────
  const filteredPatients = patients.filter((patient) => {
    if (filterStatus === "ALL") return true;
    if (filterStatus === "EMERGENCY") return patient.isEmergency;
    return patient.status === filterStatus;
  });

  // ─── Stats ─────────────────────────────────────────────────────────────────
  const stats = {
    total: patients.length,
    emergency: patients.filter((p) => p.isEmergency).length,
    completed: patients.filter((p) => p.status === "COMPLETED").length,
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        {/* ── Header ── */}
        <div className="max-w-7xl mx-auto mb-8">
          <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3 mb-2">
            <Users size={36} className="text-blue-600" />
            My Patients
          </h1>
          <p className="text-gray-600">Manage patients assigned to you</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <StatCard
              icon={<Users size={24} className="text-blue-600" />}
              label="Assigned Patients"
              value={stats.total}
              color="blue"
            />
            <StatCard
              icon={<AlertCircle size={24} className="text-red-600" />}
              label="Emergency Cases"
              value={stats.emergency}
              color="red"
            />
            <StatCard
              icon={<CheckCircle2 size={24} className="text-green-600" />}
              label="Completed"
              value={stats.completed}
              color="green"
            />
          </div>
        </div>

        {/* ── Filter ── */}
        <div className="max-w-7xl mx-auto mb-8">
          <div className="bg-white rounded-lg shadow-md p-4">
            <label className="text-sm font-semibold text-gray-700 mr-4">
              Filter by Status:
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Status</option>
              <option value="EMERGENCY">Emergencies</option>
              <option value="NEW">New</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        {/* ── Patient Grid ── */}
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader size="large" text="Loading your patients..." />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <Users size={48} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-semibold text-gray-600">
                No patients found
              </h3>
              <p className="text-gray-500 mt-2">
                {filterStatus !== "ALL"
                  ? "No patients match the selected status"
                  : "You have no assigned patients yet"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPatients.map((patient) => (
                <PatientCard
                  key={patient._id}
                  patient={patient}
                  cardType="small"
                  onViewDetails={() => {
                    console.log("Navigating to patient", patient._id);
                    setSelectedPatient(patient);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── Patient Detail Modal ── */}
        {selectedPatient && (
          <PatientDetailModal
            patient={selectedPatient}
            onClose={() => setSelectedPatient(null)}
          />
        )}
      </div>
    </MainLayout>
  );
};

// ─── StatCard ──────────────────────────────────────────────────────────────
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: "blue" | "red" | "green";
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, color }) => {
  const colorMap = {
    blue: "bg-blue-50 border-blue-200",
    red: "bg-red-50 border-red-200",
    green: "bg-green-50 border-green-200",
  };

  return (
    <div className={`border-2 ${colorMap[color]} rounded-lg p-4`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 font-medium">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className="opacity-60">{icon}</div>
      </div>
    </div>
  );
};

export default MyPatient;
