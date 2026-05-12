import React from "react";
import { TrendingUp, TrendingDown, AlertCircle } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: {
    direction: "up" | "down";
    percentage: number;
  };
  color?: "blue" | "green" | "red" | "orange" | "purple" | "gray";
  onClick?: () => void;
}

const colorClasses = {
  blue: "bg-blue-50 text-blue-900 border-blue-200",
  green: "bg-green-50 text-green-900 border-green-200",
  red: "bg-red-50 text-red-900 border-red-200",
  orange: "bg-orange-50 text-orange-900 border-orange-200",
  purple: "bg-purple-50 text-purple-900 border-purple-200",
  gray: "bg-gray-50 text-gray-900 border-gray-200",
};

const iconColors = {
  blue: "text-blue-600",
  green: "text-green-600",
  red: "text-red-600",
  orange: "text-orange-600",
  purple: "text-purple-600",
  gray: "text-gray-600",
};

const trendColors = {
  blue: "bg-blue-100",
  green: "bg-green-100",
  red: "bg-red-100",
  orange: "bg-orange-100",
  purple: "bg-purple-100",
  gray: "bg-gray-100",
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  color = "gray",
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-lg border ${colorClasses[color]} transition-all cursor-pointer hover:shadow-lg ${
        onClick ? "hover:scale-105" : ""
      }`}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <p className="text-xs font-semibold text-opacity-70 mb-1">{title}</p>
          <p className="text-2xl font-bold mb-1">{value}</p>
          {subtitle && <p className="text-xs text-opacity-70">{subtitle}</p>}
        </div>
        {icon && <div className={`${iconColors[color]} text-2xl`}>{icon}</div>}
      </div>

      {trend && (
        <div className={`mt-3 flex items-center gap-1 text-xs font-semibold ${trendColors[color]} rounded px-2 py-1 w-fit`}>
          {trend.direction === "up" ? (
            <TrendingUp size={14} />
          ) : (
            <TrendingDown size={14} />
          )}
          <span>{trend.percentage}%</span>
        </div>
      )}
    </div>
  );
};

export const AlertCard: React.FC<{ title: string; message: string; type: "warning" | "error" | "info" }> = ({
  title,
  message,
  type,
}) => {
  const typeClasses = {
    warning: "bg-yellow-50 border-yellow-200 text-yellow-800",
    error: "bg-red-50 border-red-200 text-red-800",
    info: "bg-blue-50 border-blue-200 text-blue-800",
  };

  return (
    <div className={`p-4 rounded-lg border flex gap-3 ${typeClasses[type]}`}>
      <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-sm">{title}</p>
        <p className="text-xs mt-1 opacity-75">{message}</p>
      </div>
    </div>
  );
};
