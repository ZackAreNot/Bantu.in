import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthUserDto, CustomerType, UserRole } from "@bantuin/shared";
import {
  ApiClientError,
  authApi,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "./api";

export function getRoleHomePath(role: UserRole): string {
  if (role === "ADMIN") return "/dashboard";
  if (role === "WORKER") return "/explore";
  return "/orders";
}

export function getWorkspaceEntryPath(role: UserRole): string {
  if (role === "ADMIN") return "/dashboard";
  return "/orders";
}

interface RegisterInput {
  role: "CUSTOMER" | "WORKER";
  name: string;
  email: string;
  password: string;
  area: string;
  phone: string;
  customerType?: CustomerType;
  categoryIds?: string[];
}

interface AuthContextValue {
  user: AuthUserDto | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUserDto>;
  register: (payload: RegisterInput) => Promise<AuthUserDto>;
  logout: () => void;
  refreshUser: () => Promise<AuthUserDto | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getAuthToken()));

  const refreshUser = useCallback(async (): Promise<AuthUserDto | null> => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const me = await authApi.me();
      setUser(me);
      return me;
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearAuthToken();
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getAuthToken()) {
      void refreshUser();
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string): Promise<AuthUserDto> => {
    const res = await authApi.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterInput): Promise<AuthUserDto> => {
    const res = await authApi.register(payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return ctx;
}
