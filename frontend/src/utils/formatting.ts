// Format vitals value based on type
export const formatVital = (key: string, value: number): string => {
  switch (key) {
    case 'temperature':
      return `${value.toFixed(1)}°C`;
    case 'spo2':
      return `${value}%`;
    case 'heartRate':
      return `${value} bpm`;
    case 'glucose':
      return `${value} mg/dL`;
    default:
      return String(value);
  }
};

// Get risk level color
export const getRiskLevelColor = (level: string) => {
  switch (level?.toUpperCase()) {
    case 'HIGH':
      return 'text-red-600 bg-red-50';
    case 'MEDIUM':
      return 'text-yellow-600 bg-yellow-50';
    case 'LOW':
      return 'text-green-600 bg-green-50';
    default:
      return 'text-gray-600 bg-gray-50';
  }
};

// Format date
export const formatDate = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Format patient name with initials
export const getPatientInitials = (name: string): string => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();
};

// Check if patient needs emergency
export const isEmergency = (riskLevel: string, vitals: any): boolean => {
  if (riskLevel === 'HIGH') return true;
  if (vitals.spo2 < 85 || vitals.temperature > 40) return true;
  return false;
};
