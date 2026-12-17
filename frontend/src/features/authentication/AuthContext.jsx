import { createContext, useContext, useEffect, useState } from "react";
import { api, clearAuthToken, getAuthToken, setAuthToken } from "../../lib/api";

const AuthContext = createContext(null);

export function getDefaultRouteForRole(role) {
  switch (role) {
    case "SUPER_ADMIN":
      return "/admin";
    case "MERCHANT_OWNER":
      return "/merchant";
    case "MERCHANT_STAFF":
      return "/scanner";
    case "COMMERCIAL":
      return "/commercial";
    default:
      return "/login";
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
      })
      .catch(() => {
        clearAuthToken();
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  async function refreshUser() {
    const res = await api.get("/auth/me");
    setUser(res.data.user);
    return res.data.user;
  }

  async function login(email, password) {
    const res = await api.post("/auth/login", { email, password });
    setAuthToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  function loginWithToken(token, loggedUser) {
    setAuthToken(token);
    setUser(loggedUser);
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      clearAuthToken();
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithToken, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
