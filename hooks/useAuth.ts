"use client";

import { useState, useCallback } from "react";
import { authAPI } from "@/lib/api";
import {
  setAuthToken,
  setAuthUser,
  getAuthUser,
  clearAuthToken,
  User,
} from "@/lib/auth";

interface UseAuthReturn {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(() => getAuthUser());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authAPI.login(email, password);
      if (response.error) {
        setError(response.error);
        return false;
      }

      if (response.data) {
        setAuthToken(response.data.token);
        setAuthUser(response.data.user);
        setUser(response.data.user);
        return true;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
    return false;
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await authAPI.register(username, email, password);
        if (response.error) {
          setError(response.error);
          return false;
        }

        if (response.data) {
          setAuthToken(response.data.token);
          setAuthUser(response.data.user);
          setUser(response.data.user);
          return true;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Registration failed";
        setError(message);
      } finally {
        setLoading(false);
      }
      return false;
    },
    []
  );

  const logout = useCallback(() => {
    clearAuthToken();
    setUser(null);
  }, []);

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
  };
}
