import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../api/client";
import { isKnownRole } from "../lib/navigation";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const INVALID_ROLE_MESSAGE =
  "Your account role could not be verified. Please sign in again or contact support.";

function normalizeAuthenticatedUser(candidate: User): User {
  if (!isKnownRole(candidate?.role)) {
    throw new Error(INVALID_ROLE_MESSAGE);
  }
  return { ...candidate, role: candidate.role };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const sessionVersion = useRef(0);

  const clearAuthError = () => setAuthError(null);

  useEffect(() => {
    const token = localStorage.getItem("assistflow_token");
    if (!token) {
      setLoading(false);
      return;
    }
    const requestVersion = sessionVersion.current;
    api.get<User>("/api/v1/auth/me")
      .then((response) => {
        if (requestVersion !== sessionVersion.current) return;
        const verifiedUser = normalizeAuthenticatedUser(response.data);
        setUser(verifiedUser);
        setAuthError(null);
      })
      .catch((error) => {
        if (requestVersion !== sessionVersion.current) return;
        localStorage.removeItem("assistflow_token");
        setUser(null);
        if (error instanceof Error && error.message === INVALID_ROLE_MESSAGE) {
          setAuthError(INVALID_ROLE_MESSAGE);
        }
      })
      .finally(() => {
        if (requestVersion === sessionVersion.current) setLoading(false);
      });
  }, []);

  const login = async (email: string, password: string) => {
  // Invalidate any previous session restoration request immediately.
  const requestVersion = ++sessionVersion.current;

  try {
    const response = await api.post<{ access_token: string; user: User }>(
      "/api/v1/auth/login",
      { email, password },
    );

    // Ignore this login if a newer login or logout has happened.
    if (requestVersion !== sessionVersion.current) {
      throw new Error("Login request was superseded.");
    }

    const verifiedUser = normalizeAuthenticatedUser(response.data.user);

    localStorage.setItem("assistflow_token", response.data.access_token);
    setUser(verifiedUser);
    setAuthError(null);
    setLoading(false);

    return verifiedUser;
  } catch (error) {
    if (requestVersion === sessionVersion.current) {
      setLoading(false);
    }
    throw error;
  }
};

  const register = async (fullName: string, email: string, password: string) => {
    await api.post("/api/v1/auth/register", {
      full_name: fullName,
      email,
      password,
    });
  };

  const logout = () => {
    sessionVersion.current += 1;
    localStorage.removeItem("assistflow_token");
    setUser(null);
    setAuthError(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, authError, clearAuthError, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
