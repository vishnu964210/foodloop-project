import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem("foodloop_access");
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get("/auth/me/");
      setUser(data);
      return data;
    } catch {
      localStorage.removeItem("foodloop_access");
      localStorage.removeItem("foodloop_refresh");
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    const handleForceLogout = () => setUser(null);
    window.addEventListener("foodloop:logout", handleForceLogout);
    return () => window.removeEventListener("foodloop:logout", handleForceLogout);
  }, [fetchMe]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login/", { email, password });
    localStorage.setItem("foodloop_access", data.access);
    localStorage.setItem("foodloop_refresh", data.refresh);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register/", payload);
    localStorage.setItem("foodloop_access", data.access);
    localStorage.setItem("foodloop_refresh", data.refresh);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    const refresh = localStorage.getItem("foodloop_refresh");
    try {
      if (refresh) {
        await api.post("/auth/logout/", { refresh });
      }
    } catch {
      // Clear local session regardless of server logout error
    } finally {
      localStorage.removeItem("foodloop_access");
      localStorage.removeItem("foodloop_refresh");
      setUser(null);
    }
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === "RESTAURANT") return "/restaurant/dashboard";
    if (role === "NGO") return "/ngo/dashboard";
    if (role === "ADMIN") return "/admin/dashboard";
    return "/";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: fetchMe,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
