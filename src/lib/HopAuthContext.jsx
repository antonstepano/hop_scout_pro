import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getToken, setToken, clearToken, apiRequest } from "./apiClient";
import { base44 } from "@/api/base44Client";

const HopAuthContext = createContext(null);

export function HopAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const parseJwt = (token) => {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      // Check expiry
      if (payload.exp && Date.now() / 1000 > payload.exp) return null;
      return payload;
    } catch {
      return null;
    }
  };

  const checkAuth = useCallback(() => {
    const token = getToken();
    if (!token) {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }
    const payload = parseJwt(token);
    if (!payload) {
      clearToken();
      setIsAuthenticated(false);
      setUser(null);
    } else {
      setUser({ username: payload.sub, email: payload.email || payload.sub });
      setIsAuthenticated(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (username, password) => {
    const response = await base44.functions.invoke("apiProxy", {
      path: "/auth/login",
      method: "POST",
      isFormData: true,
      formFields: { username, password },
    });

    const result = response.data;
    if (!result.ok) {
      const msg = result.data?.detail || "Ошибка авторизации";
      throw new Error(msg);
    }

    setToken(result.data.access_token);
    checkAuth();
  };

  const register = async (email, username, password) => {
    await apiRequest("/auth/register", {
      method: "POST",
      body: { email, username, password },
    });
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setIsAuthenticated(false);
  };

  const deleteAccount = async () => {
    await apiRequest("/auth/me", { method: "DELETE" });
    logout();
  };

  return (
    <HopAuthContext.Provider value={{ user, isAuthenticated, loading, login, register, logout, deleteAccount }}>
      {children}
    </HopAuthContext.Provider>
  );
}

export function useHopAuth() {
  const ctx = useContext(HopAuthContext);
  if (!ctx) throw new Error("useHopAuth must be inside HopAuthProvider");
  return ctx;
}