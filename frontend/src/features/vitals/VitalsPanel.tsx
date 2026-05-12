import React, { useState } from "react";
import { useVitalsManual } from "../../hooks/useApi";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { getVitalStatus } from "../../store/vitalsStore";
import { Activity, RefreshCw, AlertCircle } from "lucide-react";

interface VitalsPanelProps {
  patientId: string;
  onVitalsFetched?: (vitals: any) => void;
}

export const VitalsPanel: React.FC<VitalsPanelProps> = ({
  patientId,
  onVitalsFetched,
}) => {
  const [vitals, setVitals] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  const { mutate: fetchVitals } = useVitalsManual();

  const handleFetchVitals = () => {
    setError(null);
    setIsLoading(true);
    fetchVitals(patientId, {
      onSuccess: (data) => {
        const vitalsData = data?.currentVitals || data;
        setVitals(vitalsData);
        setLastFetched(new Date());
        setIsLoading(false);
        onVitalsFetched?.(vitalsData);
      },
      onError: (err: any) => {
        setError(err.message || "Failed to fetch vitals");
        setIsLoading(false);
      },
    });
  };

  const vitalKeys = [
    { key: "temperature", label: "Temperature", unit: "°C" },
    { key: "heartRate", label: "Heart Rate", unit: "bpm" },
    { key: "spo2", label: "SpO₂", unit: "%" },
    { key: "glucose", label: "Glucose", unit: "mg/dL" },
  ];

  return (
    <Card>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Activity className="text-blue-600" size={20} />
          <h2 className="text-lg font-semibold">Live Vitals</h2>
        </div>
        <Button
          onClick={handleFetchVitals}
          isLoading={isLoading}
          size="sm"
          variant="outline"
        >
          <RefreshCw size={14} className="mr-1" />
          Fetch Vitals
        </Button>
      </div>

      {error && (
        <div className="text-red-600 text-sm bg-red-50 p-2 rounded mb-3 flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {!vitals && !isLoading && (
        <div className="text-center py-8 text-gray-500">
          <Activity size={48} className="mx-auto mb-2 text-gray-300" />
          No vitals yet. Click "Fetch Vitals".
        </div>
      )}

      {isLoading && <div className="text-center py-8">Fetching vitals...</div>}

      {vitals && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {vitalKeys.map(({ key, label, unit }) => {
              const value = vitals[key];
              const status = getVitalStatus(key, value);
              return (
                <div
                  key={key}
                  className={`p-3 rounded-lg text-center ${status === "critical" ? "bg-red-50" : status === "warning" ? "bg-yellow-50" : "bg-gray-50"}`}
                >
                  <p className="text-xs text-gray-600">{label}</p>
                  <p
                    className={`text-xl font-bold ${status === "critical" ? "text-red-700" : status === "warning" ? "text-yellow-700" : "text-gray-900"}`}
                  >
                    {value !== undefined ? value : "--"} {unit}
                  </p>
                </div>
              );
            })}
          </div>
          {lastFetched && (
            <p className="text-xs text-gray-400 mt-3">
              Last fetched: {lastFetched.toLocaleTimeString()}
            </p>
          )}
        </>
      )}
    </Card>
  );
};
