import React from 'react';

interface CardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  headerAction?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, children, className = '', headerAction }) => {
  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      {title && (
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {headerAction}
        </div>
      )}
      <div className={title ? 'px-6 py-4' : 'p-6'}>{children}</div>
    </div>
  );
};

export const VitalCard: React.FC<{
  label: string;
  value: string | number;
  status: 'critical' | 'warning' | 'normal';
  unit?: string;
}> = ({ label, value, status, unit }) => {
  const statusStyles = {
    critical: 'bg-red-50 border-red-200 text-red-700',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    normal: 'bg-green-50 border-green-200 text-green-700',
  };

  const dotColor = {
    critical: 'bg-red-500',
    warning: 'bg-yellow-500',
    normal: 'bg-green-500',
  };

  return (
    <div className={`border rounded-lg p-4 ${statusStyles[status]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">{label}</span>
        <div className={`w-2 h-2 rounded-full ${dotColor[status]}`} />
      </div>
      <div className="text-2xl font-bold">
        {value} <span className="text-sm">{unit}</span>
      </div>
    </div>
  );
};
