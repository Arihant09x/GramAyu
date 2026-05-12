import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { doctorAPI } from "../../api/doctor";
import { showToast } from "../../utils/toastConfig";
import { Loader } from "../../components/Loader";
import { Card } from "../../components/Card";
import { MainLayout } from "../../layouts/MainLayout";
import {
  Users,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  Search,
  Filter,
  User,
  Phone,
  MapPin,
  Calendar,
  HeartPulse,
} from "lucide-react";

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

export const DoctorMyPatients: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  // Fetch assigned patients for doctor
  const { data: patients = [], isLoading } = useQuery<Patient[]>({
    queryKey: ["doctor-patients"],
    queryFn: async () => {
      try {
        const response = await doctorAPI.getMyPatients();
        const raw = response.data;

        const list: Patient[] =
          raw?.patients ?? raw?.data?.patients ?? raw?.data ?? [];

        if (!Array.isArray(list)) {
          console.error("Unexpected response shape:", raw);
          return [];
        }

        return list;
      } catch (err) {
        showToast.error("Failed to load your patients");
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  // Filter patients based on search and status
  const filteredPatients = patients.filter((patient) => {
    // Status filter
    if (filterStatus !== "ALL") {
      if (filterStatus === "EMERGENCY" && !patient.isEmergency) return false;
      if (filterStatus !== "EMERGENCY" && patient.status !== filterStatus)
        return false;
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        patient.name.toLowerCase().includes(term) ||
        patient.phone.includes(term) ||
        patient.village.toLowerCase().includes(term)
      );
    }

    return true;
  });

  const stats = {
    total: patients.length,
    emergency: patients.filter((p) => p.isEmergency).length,
    inProgress: patients.filter((p) => p.status === "IN_PROGRESS").length,
    completed: patients.filter((p) => p.status === "COMPLETED").length,
  };

  const getStatusColor = (status: string, isEmergency: boolean) => {
    if (isEmergency) return "bg-red-100 text-red-800";
    switch (status) {
      case "NEW":
        return "bg-blue-100 text-blue-800";
      case "IN_PROGRESS":
        return "bg-yellow-100 text-yellow-800";
      case "COMPLETED":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        {/* Header */}
        <div className="max-w-7xl mx-auto mb-8">
          <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3 mb-2">
            <Users size={36} className="text-purple-600" />
            My Patients
          </h1>
          <p className="text-gray-600">Manage patients assigned to you</p>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <StatCard
              icon={<Users size={24} className="text-purple-600" />}
              label="Total Patients"
              value={stats.total}
              color="purple"
            />
            <StatCard
              icon={<AlertCircle size={24} className="text-red-600" />}
              label="Emergency"
              value={stats.emergency}
              color="red"
            />
            <StatCard
              icon={<Stethoscope size={24} className="text-yellow-600" />}
              label="In Progress"
              value={stats.inProgress}
              color="yellow"
            />
            <StatCard
              icon={<CheckCircle2 size={24} className="text-green-600" />}
              label="Completed"
              value={stats.completed}
              color="green"
            />
          </div>
        </div>

        {/* Search and Filter */}
        <div className="max-w-7xl mx-auto mb-8">
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Search */}
              <div className="relative">
                <Search
                  size={20}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search by name, phone, or village..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Filter */}
              <div className="flex items-center gap-2">
                <Filter size={20} className="text-gray-400" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="ALL">All Status</option>
                  <option value="EMERGENCY">Emergency Only</option>
                  <option value="NEW">New</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Patients Grid */}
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
                {searchTerm || filterStatus !== "ALL"
                  ? "No patients match your search criteria"
                  : "You have no assigned patients yet"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPatients.map((patient) => (
                <PatientCard
                  key={patient._id}
                  patient={patient}
                  onViewDetails={() => {
                    navigate(`/doctor/patient/${patient._id}`);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

// Patient Card Component
const PatientCard: React.FC<{
  patient: Patient;
  onViewDetails: () => void;
}> = ({ patient, onViewDetails }) => {
  const getRiskBadge = (level: string) => {
    switch (level) {
      case "HIGH":
        return "bg-red-100 text-red-800";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-green-100 text-green-800";
    }
  };

  return (
    <div
      className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all cursor-pointer overflow-hidden"
      onClick={onViewDetails}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-white">{patient.name}</h3>
            <p className="text-purple-100 text-xs flex items-center gap-1 mt-1">
              <User size={12} />
              {patient.age} yrs • {patient.gender}
            </p>
          </div>
          {patient.isEmergency && (
            <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-xs font-bold animate-pulse">
              EMERGENCY
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Location & Contact */}
        <div className="space-y-1 text-sm">
          <p className="text-gray-600 flex items-center gap-2">
            <MapPin size={14} className="text-purple-600" />
            {patient.village}
          </p>
          <p className="text-gray-600 flex items-center gap-2">
            <Phone size={14} className="text-purple-600" />
            {patient.phone}
          </p>
        </div>

        {/* Key Vitals */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-red-50 p-2 rounded text-center">
            <p className="text-xs text-red-600">Temp</p>
            <p className="text-lg font-bold text-red-800">
              {patient.vitals?.temperature || "--"}°C
            </p>
          </div>
          <div className="bg-blue-50 p-2 rounded text-center">
            <p className="text-xs text-blue-600">SpO₂</p>
            <p className="text-lg font-bold text-blue-800">
              {patient.vitals?.spo2 || "--"}%
            </p>
          </div>
          <div className="bg-pink-50 p-2 rounded text-center">
            <p className="text-xs text-pink-600">Heart</p>
            <p className="text-lg font-bold text-pink-800">
              {patient.vitals?.heartRate || "--"}
            </p>
          </div>
        </div>

        {/* AI Diagnosis */}
        {patient.aiAnalysis && (
          <div className="bg-indigo-50 p-2 rounded">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-indigo-600">Diagnosis</p>
                <p className="text-sm font-semibold text-indigo-900">
                  {patient.aiAnalysis.disease}
                </p>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${getRiskBadge(
                  patient.aiAnalysis.riskLevel,
                )}`}
              >
                {patient.aiAnalysis.riskLevel} Risk
              </span>
            </div>
          </div>
        )}

        {/* Status */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <span
            className={`text-xs px-2 py-1 rounded-full ${getStatusColor(
              patient.status,
              patient.isEmergency,
            )}`}
          >
            {patient.isEmergency ? "EMERGENCY" : patient.status}
          </span>
          <button className="text-purple-600 hover:text-purple-800 text-sm font-medium">
            View Details →
          </button>
        </div>
      </div>
    </div>
  );
};

// Stat Card Component
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: "purple" | "red" | "yellow" | "green";
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, color }) => {
  const colorMap = {
    purple: "bg-purple-50 border-purple-200",
    red: "bg-red-50 border-red-200",
    yellow: "bg-yellow-50 border-yellow-200",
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

const getStatusColor = (status: string, isEmergency: boolean) => {
  if (isEmergency) return "bg-red-100 text-red-800 border-red-200";
  switch (status) {
    case "NEW":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "IN_PROGRESS":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "COMPLETED":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export default DoctorMyPatients;
