import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { patientAPI } from "../../api/patient";
import { showToast } from "../../utils/toastConfig";
import { Loader } from "../../components/Loader";
import PatientCard from "./PatientCard";
import PatientDetailModal from "./PatientDetailModal";
import { Search, AlertCircle, MapPin, Stethoscope } from "lucide-react";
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

type SearchType = "name" | "phone" | "village" | "disease" | "all";

export const SearchPatient: React.FC = () => {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("all");
  const [filterEmergency, setFilterEmergency] = useState(false);
  const navigate = useNavigate();

  // Fetch all patients - USE CORRECT API ENDPOINT
  const { data: allPatients = [], isLoading } = useQuery({
    queryKey: ["all-patients-search"],
    queryFn: async () => {
      try {
        // Use getMyPatients for operator (their assigned patients)
        // Or use a dedicated search endpoint
        const response = await patientAPI.getMyPatients();
        const raw = response.data;

        console.log("Search API response:", raw);

        // Handle different response structures
        const list: Patient[] =
          raw?.patients ?? raw?.data?.patients ?? raw?.data ?? [];

        if (!Array.isArray(list)) {
          console.error("Unexpected response shape:", raw);
          return [];
        }

        return list;
      } catch (err: any) {
        console.error("Search error:", err);
        showToast.error(
          err.response?.data?.error || "Failed to search patients",
        );
        return [];
      }
    },
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });

  // Filter patients based on search criteria
  const filteredPatients = allPatients.filter((patient: Patient) => {
    // Emergency filter
    if (filterEmergency && !patient.isEmergency) return false;

    // If no search term, return all
    if (!searchTerm.trim()) return true;

    const term = searchTerm.toLowerCase();

    // Search by type
    switch (searchType) {
      case "name":
        return patient.name.toLowerCase().includes(term);
      case "phone":
        return patient.phone?.includes(term) || false;
      case "village":
        return patient.village?.toLowerCase().includes(term) || false;
      case "disease":
        return (
          patient.aiAnalysis?.disease?.toLowerCase().includes(term) || false
        );
      case "all":
      default:
        return (
          patient.name.toLowerCase().includes(term) ||
          (patient.phone && patient.phone.includes(term)) ||
          (patient.village && patient.village.toLowerCase().includes(term)) ||
          (patient.aiAnalysis?.disease &&
            patient.aiAnalysis.disease.toLowerCase().includes(term))
        );
    }
  });

  return (
    <MainLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        {/* Header */}
        <div className="max-w-6xl mx-auto mb-8">
          <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3 mb-2">
            <Search size={36} className="text-green-600" />
            Search Patients
          </h1>
          <p className="text-gray-600">
            Find and manage patients assigned to you
          </p>
        </div>

        {/* Search Section */}
        <div className="max-w-6xl mx-auto mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
            {/* Main Search Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Search Patients
              </label>
              <div className="relative">
                <Search
                  size={20}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search by name, phone, village, or disease..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 transition"
                />
              </div>
            </div>

            {/* Search Options Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Search Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Search Type
                </label>
                <select
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value as SearchType)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 transition"
                >
                  <option value="all">Search All Fields</option>
                  <option value="name">By Patient Name</option>
                  <option value="phone">By Phone Number</option>
                  <option value="village">By Village</option>
                  <option value="disease">By Disease</option>
                </select>
              </div>

              {/* Emergency Filter */}
              <div className="flex items-center pt-6">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterEmergency}
                    onChange={(e) => setFilterEmergency(e.target.checked)}
                    className="w-5 h-5 text-red-600 rounded focus:ring-2 focus:ring-red-500"
                  />
                  <span className="font-semibold text-gray-700 flex items-center gap-2">
                    <AlertCircle size={18} className="text-red-600" />
                    Emergency Cases Only
                  </span>
                </label>
              </div>
            </div>

            {/* Search Results Summary */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                <strong>Found {filteredPatients.length} patient(s)</strong>
                {searchTerm && <span> matching "{searchTerm}"</span>}
                {filterEmergency && <span> (Emergency cases only)</span>}
              </p>
            </div>
          </div>
        </div>

        {/* Results Grid */}
        <div className="max-w-6xl mx-auto">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader size="large" text="Searching patients..." />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <Search size={48} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-semibold text-gray-600">
                No patients found
              </h3>
              <p className="text-gray-500 mt-2">
                Try adjusting your search criteria or filters
              </p>
            </div>
          ) : (
            <>
              {/* Quick Info Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <QuickInfoCard
                  icon={<AlertCircle size={20} className="text-red-600" />}
                  label="Emergency Cases"
                  value={filteredPatients.filter((p) => p.isEmergency).length}
                  color="red"
                />
                <QuickInfoCard
                  icon={<Stethoscope size={20} className="text-blue-600" />}
                  label="In Progress"
                  value={
                    filteredPatients.filter((p) => p.status === "IN_PROGRESS")
                      .length
                  }
                  color="blue"
                />
                <QuickInfoCard
                  icon={<MapPin size={20} className="text-green-600" />}
                  label="Different Villages"
                  value={new Set(filteredPatients.map((p) => p.village)).size}
                  color="green"
                />
              </div>

              {/* Patients Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPatients.map((patient) => (
                  <PatientCard
                    key={patient._id}
                    patient={patient}
                    cardType="small"
                    onViewDetails={() => {
                      console.log("Navigating to patient:", patient._id);
                      navigate(`/operator/patient/${patient._id}`);
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Patient Detail Modal */}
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

interface QuickInfoCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: "red" | "blue" | "green";
}

const QuickInfoCard: React.FC<QuickInfoCardProps> = ({
  icon,
  label,
  value,
  color,
}) => {
  const colorMap = {
    red: "bg-red-50 border-red-200",
    blue: "bg-blue-50 border-blue-200",
    green: "bg-green-50 border-green-200",
  };

  return (
    <div className={`border-2 ${colorMap[color]} rounded-lg p-4`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className="opacity-60">{icon}</div>
      </div>
    </div>
  );
};

export default SearchPatient;
