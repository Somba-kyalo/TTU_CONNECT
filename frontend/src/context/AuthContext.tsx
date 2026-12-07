import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, refreshAccessToken, setAccessToken } from "../api/client";
import type { UserSession } from "../types/api";

interface AuthContextValue {
  user: UserSession | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserSession>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<UserSession | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  const reloadUser = useCallback(async (): Promise<UserSession | null> => {
    try {
      const me = await apiFetch<UserSession>("/auth/me/");
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = await refreshAccessToken();
      if (token && active) {
        await reloadUser();
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [reloadUser]);

  const login = useCallback(async (email: string, password: string): Promise<UserSession> => {
    const res = await apiFetch<{ access: string; user: UserSession }>("/auth/login/", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      skipAuthRefresh: true,
    });
    setAccessToken(res.access);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout/", { method: "POST", skipAuthRefresh: true });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, reloadUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
