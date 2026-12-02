
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isKnownRole } from "../lib/navigation";
import type { Role } from "../types";

interface ProtectedRouteProps {
  roles?: Role[];
}

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  // Wait until authentication restoration finishes.
  if (loading) {
    return (
      <div className="page-loading" role="status">
        Loading...
      </div>
    );
  }

  // User must be authenticated.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Reject unknown or invalid roles.
  if (!isKnownRole(user.role)) {
    return <Navigate to="/login" replace />;
  }

  // Check whether the user's role is authorized.
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
}
