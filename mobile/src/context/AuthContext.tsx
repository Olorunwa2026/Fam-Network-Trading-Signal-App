import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api } from "../services/api";
import { User } from "../types";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.init().then(async () => {
      if (api.isAuthenticated()) {
        try {
          const profile = await api.getProfile();
          if (profile.role === "SUBSCRIBER") {
            setUser(profile);
          } else {
            await api.logout();
          }
        } catch {
          await api.logout();
        }
      }
      setLoading(false);
    });
  }, []);

  const login = async (email: string, password: string) => {
    const u = await api.login(email, password);
    if (u.role !== "SUBSCRIBER") {
      await api.logout();
      throw new Error("This app is for subscribers only");
    }
    setUser(u);
  };

  const register = async (email: string, password: string, name: string) => {
    const u = await api.register(email, password, name);
    setUser(u);
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
