import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authApi, getToken, setToken, removeToken } from "@/lib/api";

export type UserRole = "farmer" | "b2b" | "customer" | "admin" | null;

interface User {
  id: string;
  name: string;
  role: UserRole;
  email?: string;
  phone?: string;
  avatar?: string;
  status?: string;
}

interface AuthContextType {
  user: User | null;
  role: UserRole;
  profile: any | null;
  login: (email: string, password: string, role?: string, phone?: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_USER_CACHE_KEY = "auth:user";
const AUTH_PROFILE_CACHE_KEY = "auth:profile";

const readCachedValue = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

const writeCachedValue = (key: string, value: unknown) => {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore cache write failures.
  }
};

const clearAuthCache = () => {
  localStorage.removeItem(AUTH_USER_CACHE_KEY);
  localStorage.removeItem(AUTH_PROFILE_CACHE_KEY);
};

const isUnauthorizedError = (error: any) => {
  const status = Number(error?.status || 0);
  const message = String(error?.message || "").toLowerCase();
  return (
    status === 401 ||
    status === 403 ||
    message.includes("invalid token") ||
    message.includes("access denied")
  );
};

const decodeTokenPayload = (token: string) => {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const cacheAuthState = (nextUser: User | null, nextProfile: any | null) => {
    writeCachedValue(AUTH_USER_CACHE_KEY, nextUser);
    writeCachedValue(AUTH_PROFILE_CACHE_KEY, nextProfile);
  };

  // On mount, check for existing token and fetch user
  useEffect(() => {
    const token = getToken();
    const cachedUser = readCachedValue<User>(AUTH_USER_CACHE_KEY);
    const cachedProfile = readCachedValue<any>(AUTH_PROFILE_CACHE_KEY);

    if (cachedUser) setUser(cachedUser);
    if (cachedProfile) setProfile(cachedProfile);

    if (!token) {
      clearAuthCache();
      setLoading(false);
      return;
    }

    if (!cachedUser) {
      const payload = decodeTokenPayload(token);
      if (payload?.id || payload?._id) {
        setUser({
          id: String(payload.id || payload._id),
          name: String(payload.name || "User"),
          role: (payload.role as UserRole) || null,
          email: payload.email ? String(payload.email) : undefined,
          phone: payload.phone ? String(payload.phone) : undefined,
        });
      }
    }

    authApi
      .getMe()
      .then((data) => {
        const nextUser = {
          id: data.user._id,
          name: data.user.name,
          role: data.user.role,
          email: data.user.email,
          phone: data.user.phone,
          avatar: data.user.avatar,
          status: data.user.status,
        } as User;
        setUser(nextUser);
        setProfile(data.profile);
        cacheAuthState(nextUser, data.profile);
      })
      .catch((error: any) => {
        if (isUnauthorizedError(error)) {
          removeToken();
          clearAuthCache();
          setUser(null);
          setProfile(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string, role?: string, phone?: string) => {
    const data = await authApi.login(email, password, role, phone);
    setToken(data.token);
    const nextUser = {
      id: data.user.id,
      name: data.user.name,
      role: data.user.role,
      email: data.user.email,
      status: data.user.status,
    } as User;
    setUser(nextUser);
    cacheAuthState(nextUser, null);
    // Fetch full profile
    try {
      const meData = await authApi.getMe();
      setProfile(meData.profile);
      cacheAuthState(nextUser, meData.profile);
    } catch {}
  };

  const register = async (data: any) => {
    const res = await authApi.register(data);
    setToken(res.token);
    const nextUser = {
      id: res.user.id,
      name: res.user.name,
      role: res.user.role,
      email: res.user.email,
      status: res.user.status,
    } as User;
    setUser(nextUser);
    cacheAuthState(nextUser, null);
    try {
      const meData = await authApi.getMe();
      setProfile(meData.profile);
      cacheAuthState(nextUser, meData.profile);
    } catch {}
  };

  const logout = () => {
    removeToken();
    clearAuthCache();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        profile,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
