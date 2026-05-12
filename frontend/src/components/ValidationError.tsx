// src/components/ValidationError.tsx
import React from "react";
import { AlertCircle } from "lucide-react";

interface ValidationErrorProps {
  error?: string;
  touched?: boolean;
}

export const ValidationError: React.FC<ValidationErrorProps> = ({
  error,
  touched,
}) => {
  if (!error || !touched) return null;

  return (
    <div className="flex items-center gap-1.5 mt-1 text-red-600 text-xs animate-slideDown">
      <AlertCircle size={12} />
      <span>{error}</span>
    </div>
  );
};
