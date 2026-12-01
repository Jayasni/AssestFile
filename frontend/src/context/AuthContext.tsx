import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../api/client";
import type { Role, User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("assistflow_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api.get<User>("/api/v1/auth/me")
      .then((response) => setUser(response.data))
      .catch(() => localStorage.removeItem("assistflow_token"))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.post<{ access_token: string; user: User }>(
      "/api/v1/auth/login",
      { email, password },
    );
    localStorage.setItem("assistflow_token", response.data.access_token);
    setUser(response.data.user);
    return response.data.user;
  };

  const register = async (fullName: string, email: string, password: string) => {
    await api.post("/api/v1/auth/register", {
      full_name: fullName,
      email,
      password,
    });
  };

  const logout = () => {
    localStorage.removeItem("assistflow_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
