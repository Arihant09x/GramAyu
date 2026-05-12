import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

/**
 * Hook to handle auth initialization and persistence on app load
 * Checks localStorage for existing token and restores it
 */
export const useAuthInit = () => {
  const { token, isAuthenticated } = useAuthStore();

  useEffect(() => {
    // Zustand persist middleware handles restoration from localStorage automatically
    // This hook ensures the auth state is properly initialized
    if (!token && isAuthenticated) {
      // Clear invalid state if token is missing
      useAuthStore.setState({ isAuthenticated: false });
    }
  }, [token, isAuthenticated]);
};

/**
 * Hook to prevent authenticated users from accessing auth pages
 * Redirects logged-in users to their dashboard
 */
export const usePreventAuthRedirect = () => {
  const navigate = useNavigate();
  const { isAuthenticated, getRole } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      const role = getRole();
      const ROLE_REDIRECT: Record<string, string> = {
        ADMIN: "/admin",
        OPERATOR: "/operator",
        DOCTOR: "/doctor",
      };
      navigate(ROLE_REDIRECT[role || "OPERATOR"] ?? "/", { replace: true });
    }
  }, [isAuthenticated, getRole, navigate]);
};

/**
 * Hook to ensure token exists before accessing protected pages
 * Used in ProtectedRoute for additional validation
 */
export const useValidateToken = () => {
  const { token, isAuthenticated } = useAuthStore();

  return {
    isValid: !!token && isAuthenticated,
    token,
  };
};
