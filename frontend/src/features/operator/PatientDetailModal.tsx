import React from "react";
import { motion } from "framer-motion";
import {
  X,
  Thermometer,
  Heart,
  Wind,
  Droplet,
  Zap,
  AlertCircle,
  Calendar,
  User,
  Phone,
  MapPin,
  Mail,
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

interface PatientDetailModalProps {
  patient: Patient;
  onClose: () => void;
}

const PatientDetailModal: React.FC<PatientDetailModalProps> = ({
  patient,
  onClose,
}) => {
  const getRiskColor = (level: string) => {
    switch (level) {
      case "HIGH":
        return "bg-red-500";
      case "MEDIUM":
        return "bg-yellow-500";
      case "LOW":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 backdrop-blur-xs bg-opacity-50 flex items-center justify-center p-4 z-50"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6 flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold">{patient.name}</h2>
            <p className="text-purple-100 mt-2 flex items-center gap-4">
              <span className="flex items-center gap-1">
                <User size={16} />
                {patient.age} yrs
              </span>
              <span className="flex items-center gap-1">
                <Phone size={16} />
                {patient.phone}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            {patient.isEmergency && (
              <div className="bg-red-500 px-4 py-2 rounded-full font-bold flex items-center gap-2">
                <AlertCircle size={20} />
                EMERGENCY
              </div>
            )}
            <button
              onClick={onClose}
              className="bg-white bg-opacity-20 hover:bg-opacity-90  cursor-pointer p-2 rounded-full transition"
            >
              <X size={20} className="text-black hover:scale-95 transition" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Patient Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Patient Information
              </h3>
              <InfoRow
                icon={<User size={18} className="text-purple-600" />}
                label="Gender"
                value={patient.gender}
              />
              <InfoRow
                icon={<MapPin size={18} className="text-purple-600" />}
                label="Village"
                value={patient.village}
              />
              <InfoRow
                icon={<Calendar size={18} className="text-purple-600" />}
                label="Registered"
                value={new Date(patient.createdAt).toLocaleDateString()}
              />
              <InfoRow
                icon={<AlertCircle size={18} className="text-purple-600" />}
                label="Status"
                value={patient.status}
              />
            </div>

            {/* Photo */}
            <div className="flex flex-col items-center">
              <img
                src={patient.photo}
                alt={patient.name}
                className="w-48 h-48 rounded-lg object-cover border-4 border-purple-200 mb-4"
              />
              <p className="text-sm text-gray-600 text-center">Patient Photo</p>
            </div>
          </div>

          {/* Vitals Section */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Current Vitals
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <VitalCard
                icon={<Thermometer size={24} className="text-red-600" />}
                label="Temperature"
                value={`${patient.vitals?.temperature ?? "--"}°C`}
                color="red"
              />
              <VitalCard
                icon={<Droplet size={24} className="text-blue-600" />}
                label="O₂ Saturation"
                value={`${patient.vitals?.spo2 ?? "--"}%`}
                color="blue"
              />
              <VitalCard
                icon={<Heart size={24} className="text-pink-600" />}
                label="Heart Rate"
                value={`${patient.vitals?.heartRate ?? "--"}`}
                color="pink"
              />
              <VitalCard
                icon={<Wind size={24} className="text-purple-600" />}
                label="BP"
                value={`${patient.vitals?.bp ?? "--"} mmHg`}
                color="purple"
              />
              <VitalCard
                icon={<Zap size={24} className="text-yellow-600" />}
                label="Glucose"
                value={`${patient.vitals?.glucose ?? "--"}`}
                color="yellow"
              />
            </div>
          </div>

          {/* AI Analysis Section */}
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-6 rounded-lg border-2 border-indigo-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <AlertCircle size={24} className="text-indigo-600" />
              AI Medical Analysis
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 font-semibold">
                  Predicted Disease
                </p>
                <p className="text-2xl font-bold text-indigo-900">
                  {patient.aiAnalysis?.disease ?? "--"}
                </p>
                <p className="text-sm text-indigo-700 mt-1">
                  Confidence: {patient.aiAnalysis?.confidence ?? "--"}%
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-2">
                  Risk Assessment
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Risk Level</span>
                    <span
                      className={`px-3 py-1 rounded-full text-white font-bold text-sm ${getRiskColor(
                        patient.aiAnalysis?.riskLevel ?? "UNKNOWN",
                      )}`}
                    >
                      {patient.aiAnalysis?.riskLevel ?? "--"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Risk Score</span>
                    <span className="text-lg font-bold text-gray-900">
                      {patient.aiAnalysis?.riskScore ?? "--"}/10
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Symptoms */}
          {patient.symptoms.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">Symptoms</h3>
              <div className="flex flex-wrap gap-2">
                {patient.symptoms.map((symptom, idx) => (
                  <span
                    key={idx}
                    className="bg-gray-200 text-gray-800 px-3 py-1 rounded-full text-sm font-medium"
                  >
                    {symptom}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Assigned Doctor */}
          {patient.assignedDoctor && (
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <h3 className="text-lg font-bold text-gray-900 mb-3">
                Assigned Medical Officer
              </h3>
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  <strong>Name:</strong> {patient.assignedDoctor.name}
                </p>
                <p className="text-sm text-gray-600 flex items-center gap-2">
                  <Mail size={16} className="text-purple-600" />
                  {patient.assignedDoctor.email}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Role:</strong> {patient.assignedDoctor.role}
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold py-2 rounded-lg transition"
            >
              Close
            </button>
            <button className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded-lg transition">
              Print Report
            </button>
            <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition">
              Contact Doctor
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 p-2">
    <div className="text-gray-600">{icon}</div>
    <div>
      <p className="text-xs text-gray-500 font-semibold uppercase">{label}</p>
      <p className="text-sm font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

interface VitalCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}

const VitalCard: React.FC<VitalCardProps> = ({ icon, label, value, color }) => {
  const colorMap = {
    red: "bg-red-50 border-red-200",
    blue: "bg-blue-50 border-blue-200",
    pink: "bg-pink-50 border-pink-200",
    purple: "bg-purple-50 border-purple-200",
    yellow: "bg-yellow-50 border-yellow-200",
  };

  return (
    <div
      className={`border-2 ${colorMap[color as keyof typeof colorMap]} rounded-lg p-3 text-center`}
    >
      <div className="flex justify-center mb-2">{icon}</div>
      <p className="text-xs text-gray-600 font-semibold mb-1">{label}</p>
      <p className="text-lg font-bold text-gray-900">{value}</p>
    </div>
  );
};

export default PatientDetailModal;
