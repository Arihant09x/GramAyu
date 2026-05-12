import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { Loader } from "../components/Loader";
import type { UserRole } from "../types";
import type { ReactNode } from "react";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { token, user, isAuthenticated } = useAuthStore();
  const [isReady, setIsReady] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Check localStorage immediately - don't depend on zustand
    const checkAuth = () => {
      const storedAuth = localStorage.getItem("auth-storage");
      if (storedAuth) {
        try {
          const authData = JSON.parse(storedAuth);
          const hasToken = !!authData?.state?.token;
          console.log("🔄 ProtectedRoute localStorage check:", {
            hasToken,
            path: location.pathname,
          });
          if (hasToken) {
            setIsReady(true);
            return;
          }
        } catch (e) {
          console.error("Auth parse error:", e);
        }
      }
      // No token at all - redirect
      console.log("❌ No token in localStorage, redirecting");
      setIsReady(true);
    };

    checkAuth();
  }, []);

  // Show loader briefly
  if (!isReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <Loader size="large" text="Verifying access..." />
      </div>
    );
  }

  // PRIMARY AUTH CHECK - localStorage only
  const storedAuth = localStorage.getItem("auth-storage");
  let finalToken = null;
  let finalUser = null;
  let finalIsAuthenticated = false;

  if (storedAuth) {
    try {
      const authData = JSON.parse(storedAuth);
      finalToken = authData?.state?.token;
      finalUser = authData?.state?.user;
      finalIsAuthenticated = !!finalToken;
    } catch (error) {
      console.error("Error reading auth storage:", error);
    }
  }

  // If no token, redirect to login
  if (!finalToken || !finalIsAuthenticated) {
    console.log("No token found, redirecting to login");
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Check role permissions
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = finalUser?.role;
    if (!userRole || !allowedRoles.includes(userRole)) {
      console.log("Role not allowed:", { userRole, allowedRoles });
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
};
