import React from "react";
import {
  AlertCircle,
  Thermometer,
  Heart,
  Droplet,
  Wind,
  Zap,
  User,
  Phone,
  MapPin,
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
}

type CardType = "small" | "full";

interface PatientCardProps {
  patient: Patient;
  onViewDetails: () => void;
  cardType?: CardType; // Optional prop, defaults to "full"
}

const PatientCard: React.FC<PatientCardProps> = ({
  patient,
  onViewDetails,
  cardType = "full", // Default to full card
}) => {
  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case "HIGH":
        return "bg-red-100 text-red-800 border-red-200";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "LOW":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusColor = (status: string, isEmergency: boolean) => {
    if (isEmergency) return "bg-red-50 border-red-300 shadow-md shadow-red-100";
    switch (status) {
      case "NEW":
        return "bg-blue-50 border-blue-300";
      case "IN_PROGRESS":
        return "bg-yellow-50 border-yellow-300";
      case "COMPLETED":
        return "bg-green-50 border-green-300";
      default:
        return "bg-gray-50 border-gray-300";
    }
  };

  // Render small card
  if (cardType === "small") {
    return (
      <div
        className={`border-2 rounded-lg overflow-hidden hover:shadow-lg transition cursor-pointer group hover:scale-105  ${getStatusColor(
          patient.status,
          patient.isEmergency,
        )}`}
        onClick={onViewDetails}
      >
        {/* Header with Emergency Badge */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-3 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={patient.photo}
                alt={patient.name}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div>
                <h3 className="text-base font-bold">{patient.name}</h3>
                <p className="text-purple-100 text-xs flex items-center gap-1">
                  <User size={12} />
                  {patient.age} yrs • {patient.gender}
                </p>
              </div>
            </div>
            {patient.isEmergency && (
              <div className="bg-red-500 text-white px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 flex-shrink-0">
                <AlertCircle size={12} />
                EMERGENCY
              </div>
            )}
          </div>
        </div>

        {/* Compact Info */}
        <div className="p-3 space-y-2 bg-white">
          {/* Key Vitals */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-red-50 p-1.5 rounded border border-red-200 text-center">
              <div className="flex items-center justify-center gap-0.5 text-red-700 text-xs font-semibold">
                <Thermometer size={12} />
                Temp
              </div>
              <p className="text-sm font-bold text-red-800">
                {patient.vitals?.temperature ?? "--"}°C
              </p>
            </div>

            <div className="bg-blue-50 p-1.5 rounded border border-blue-200 text-center">
              <div className="flex items-center justify-center gap-0.5 text-blue-700 text-xs font-semibold">
                <Droplet size={12} />
                O₂
              </div>
              <p className="text-sm font-bold text-blue-800">
                {patient.vitals?.spo2 ?? "--"}%
              </p>
            </div>

            <div className="bg-pink-50 p-1.5 rounded border border-pink-200 text-center">
              <div className="flex items-center justify-center gap-0.5 text-pink-700 text-xs font-semibold">
                <Heart size={12} />
                HR
              </div>
              <p className="text-sm font-bold text-pink-800">
                {patient.vitals?.heartRate ?? "--"}
              </p>
            </div>
          </div>

          {/* Risk Level Badge */}
          <div className="flex items-center justify-between pt-1">
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded border ${getRiskLevelColor(
                patient.aiAnalysis?.riskLevel ?? "UNKNOWN",
              )}`}
            >
              {patient.aiAnalysis?.riskLevel ?? "--"} Risk
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails();
              }}
              className="text-purple-600 hover:text-purple-800 font-semibold text-xs group-hover:underline"
            >
              View →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render full card (original design)
  return (
    <div
      className={`border-2 rounded-lg overflow-hidden hover:shadow-lg transition cursor-pointer group ${getStatusColor(
        patient.status,
        patient.isEmergency,
      )}`}
      onClick={onViewDetails}
    >
      {/* Header with Emergency Badge */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-4 relative">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold">{patient.name}</h3>
            <p className="text-purple-100 text-sm flex items-center gap-1 mt-1">
              <User size={14} />
              {patient.age} yrs • {patient.gender}
            </p>
          </div>
          {patient.isEmergency && (
            <div className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <AlertCircle size={14} />
              EMERGENCY
            </div>
          )}
        </div>
      </div>

      {/* Patient Info */}
      <div className="p-4 space-y-3">
        {/* Location & Contact */}
        <div className="space-y-2 pb-3 border-b border-gray-200">
          <p className="text-sm text-gray-600 flex items-center gap-2">
            <MapPin size={16} className="text-purple-600" />
            {patient.village}
          </p>
          <p className="text-sm text-gray-600 flex items-center gap-2">
            <Phone size={16} className="text-purple-600" />
            {patient.phone}
          </p>
        </div>

        {/* Vitals Summary */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-red-50 p-2 rounded border border-red-200">
            <div className="flex items-center gap-1 text-red-700 text-xs font-semibold">
              <Thermometer size={14} />
              Temp
            </div>
            <p className="text-lg font-bold text-red-800">
              {patient.vitals?.temperature ?? "--"}°C
            </p>
          </div>

          <div className="bg-blue-50 p-2 rounded border border-blue-200">
            <div className="flex items-center gap-1 text-blue-700 text-xs font-semibold">
              <Droplet size={14} />
              O₂
            </div>
            <p className="text-lg font-bold text-blue-800">
              {patient.vitals?.spo2 ?? "--"}%
            </p>
          </div>

          <div className="bg-pink-50 p-2 rounded border border-pink-200">
            <div className="flex items-center gap-1 text-pink-700 text-xs font-semibold">
              <Heart size={14} />
              HR
            </div>
            <p className="text-lg font-bold text-pink-800">
              {patient.vitals?.heartRate ?? "--"}
            </p>
          </div>

          <div className="bg-green-50 p-2 rounded border border-green-200">
            <div className="flex items-center gap-1 text-green-700 text-xs font-semibold">
              <Zap size={14} />
              Glucose
            </div>
            <p className="text-lg font-bold text-green-800">
              {patient.vitals?.glucose ?? "--"}
            </p>
          </div>
        </div>

        {/* Blood Pressure */}
        <div className="bg-gray-50 p-2 rounded border border-gray-200">
          <div className="flex items-center gap-1 text-gray-700 text-xs font-semibold mb-1">
            <Wind size={14} />
            Blood Pressure
          </div>
          <p className="text-base font-bold text-gray-800">
            {patient.vitals?.bp ?? "--"} mmHg
          </p>
        </div>

        {/* AI Analysis */}
        <div className="bg-indigo-50 p-3 rounded border border-indigo-200 space-y-2">
          <p className="text-xs font-semibold text-indigo-700">AI Analysis</p>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-bold text-indigo-900">
                {patient.aiAnalysis?.disease ?? "--"}
              </p>
              <p className="text-xs text-indigo-700">
                Confidence: {patient.aiAnalysis?.confidence ?? "--"}%
              </p>
            </div>
            <span
              className={`text-xs font-bold px-2 py-1 rounded border ${getRiskLevelColor(
                patient.aiAnalysis?.riskLevel ?? "UNKNOWN",
              )}`}
            >
              {patient.aiAnalysis?.riskLevel ?? "--"} Risk
            </span>
          </div>
        </div>

        {/* Symptoms */}
        {patient.symptoms.length > 0 && (
          <div className="pt-2">
            <p className="text-xs font-semibold text-gray-700 mb-2">
              Symptoms:
            </p>
            <div className="flex flex-wrap gap-1">
              {patient.symptoms.slice(0, 3).map((symptom, idx) => (
                <span
                  key={idx}
                  className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded"
                >
                  {symptom}
                </span>
              ))}
              {patient.symptoms.length > 3 && (
                <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                  +{patient.symptoms.length - 3}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Assigned Doctor */}
        {patient.assignedDoctor && (
          <div className="bg-purple-50 p-2 rounded border border-purple-200 text-sm">
            <p className="text-xs font-semibold text-purple-700 mb-1">
              Assigned Doctor
            </p>
            <p className="font-semibold text-purple-900">
              {patient.assignedDoctor.name}
            </p>
          </div>
        )}

        {/* Status Badge & CTA */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
          <span
            className={`text-xs font-bold px-3 py-1 rounded ${
              patient.isEmergency
                ? "bg-red-200 text-red-800"
                : patient.status === "NEW"
                  ? "bg-blue-200 text-blue-800"
                  : patient.status === "IN_PROGRESS"
                    ? "bg-yellow-200 text-yellow-800"
                    : "bg-green-200 text-green-800"
            }`}
          >
            {patient.status}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails();
            }}
            className="text-purple-600 hover:text-purple-800 font-semibold text-sm group-hover:underline"
          >
            View Details →
          </button>
        </div>
      </div>
    </div>
  );
};

export default PatientCard;
