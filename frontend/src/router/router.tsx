import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";

import { AuthPage } from "../pages/LoginPage";
import { OperatorDashboard } from "../features/operator/OperatorDashboard";
import { AddPatientPage } from "../features/operator/AddPatientPage";
import { PatientDetailPage } from "../features/operator/PatientDetailPage";
import { DoctorDashboard } from "../features/doctor/DoctorDashboard";
import { TreatmentPage } from "../features/doctor/TreatmentPage";
import { AdminDashboard } from "../features/admin/AdminDashboard";
import LandingPage from "../pages/landingPage";
import MyPatient from "../features/operator/MyPatient";
import SearchPatient from "../features/operator/SearchPatient";
import DoctorMyPatients from "../features/doctor/DoctorPatient";

export function UnauthorizedPage() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="mb-2 text-4xl font-bold text-gray-900">Access Denied</h1>
        <p className="mb-4 text-gray-600">
          You don't have permission to access this page
        </p>
        <a href="/" className="text-blue-600 hover:underline">
          Go Home
        </a>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="mb-2 text-4xl font-bold text-gray-900">
          404 - Not Found
        </h1>
        <p className="mb-4 text-gray-600">
          The page you're looking for doesn't exist
        </p>
        <a href="/login" className="text-blue-600 hover:underline">
          Back to Login
        </a>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <AuthPage />,
  },
  {
    path: "/register",
    element: <AuthPage />,
  },
  {
    path: "/operator",
    element: (
      <ProtectedRoute allowedRoles={["OPERATOR"]}>
        <OperatorDashboard />
      </ProtectedRoute>
    ),
  },
  // More specific routes FIRST
  {
    path: "/operator/patient/:patientId",
    element: (
      <ProtectedRoute allowedRoles={["OPERATOR"]}>
        <PatientDetailPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/operator/add-patient",
    element: (
      <ProtectedRoute allowedRoles={["OPERATOR"]}>
        <AddPatientPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/operator/patients",
    element: (
      <ProtectedRoute allowedRoles={["OPERATOR"]}>
        <MyPatient />
      </ProtectedRoute>
    ),
  },
  {
    path: "/operator/search",
    element: (
      <ProtectedRoute allowedRoles={["OPERATOR"]}>
        <SearchPatient />
      </ProtectedRoute>
    ),
  },
  // Doctor routes
  {
    path: "/doctor",
    element: (
      <ProtectedRoute allowedRoles={["DOCTOR"]}>
        <DoctorDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/doctor/patient/:patientId",
    element: (
      <ProtectedRoute allowedRoles={["DOCTOR"]}>
        <TreatmentPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/doctor/patients/",
    element: (
      <ProtectedRoute allowedRoles={["DOCTOR"]}>
        <DoctorMyPatients />
      </ProtectedRoute>
    ),
  },
  // Admin routes
  {
    path: "/admin",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN"]}>
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/unauthorized",
    element: <UnauthorizedPage />,
  },
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
