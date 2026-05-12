import React, { type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import {
  BookText,
  Briefcase,
  ChartNoAxesCombined,
  Search,
  ShieldUser,
  Stethoscope,
  UserRoundPlus,
  Users,
} from "lucide-react";

interface MenuItem {
  label: string;
  path: string;
  icon: ReactNode;
}

const menuItems: Record<string, MenuItem[]> = {
  ADMIN: [
    { label: "Dashboard", path: "/admin", icon: <ChartNoAxesCombined /> },
    {
      label: "Assign Doctor",
      path: "/admin/assign-doctor",
      icon: <Stethoscope />,
    },
  ],
  OPERATOR: [
    { label: "Dashboard", path: "/operator", icon: <ChartNoAxesCombined /> },
    {
      label: "Add Patient",
      path: "/operator/add-patient",
      icon: <UserRoundPlus />,
    },
    { label: "My Patients", path: "/operator/patients", icon: <BookText /> },
    { label: "Search Patient", path: "/operator/search", icon: <Search /> },
  ],
  DOCTOR: [
    { label: "Dashboard", path: "/doctor", icon: <ChartNoAxesCombined /> },
    { label: "My Patients", path: "/doctor/patients", icon: <ShieldUser /> },
  ],
};

export const Sidebar: React.FC = () => {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) return null;

  const items = menuItems[user.role] || [];

  return (
    <aside className="w-64 bg-gray-50 border-r border-gray-200 min-h-screen">
      <div className="p-6 space-y-8">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
                isActive
                  ? "bg-blue-50 text-blue-600 font-semibold"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
};
