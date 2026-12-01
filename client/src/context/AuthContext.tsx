import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../services/api';

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
  isSimulated?: boolean;
}

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isStaff: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthUser>;
  loginSimulated: (demoUser: AuthUser, rememberMe?: boolean) => AuthUser;
  register: (payload: Record<string, unknown>, rememberMe?: boolean) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('supportx_user') || sessionStorage.getItem('supportx_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('supportx_token')));

  useEffect(() => {
    const token = localStorage.getItem('supportx_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('supportx_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('supportx_token');
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = (sessionUser: AuthUser, rememberMe = true, token: string | null = null) => {
    localStorage.removeItem('supportx_user');
    sessionStorage.removeItem('supportx_user');
    localStorage.removeItem('supportx_token');

    const safeUser: AuthUser = {
      id: sessionUser.id,
      full_name: sessionUser.full_name,
      email: sessionUser.email,
      role: sessionUser.role,
      isSimulated: Boolean(sessionUser.isSimulated),
    };

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('supportx_user', JSON.stringify(safeUser));
    if (token && rememberMe) {
      localStorage.setItem('supportx_token', token);
    }
    setUser(safeUser);
    return safeUser;
  };

  const login = async (email: string, password: string, rememberMe = true) => {
    const res = await api.post('/auth/login', { email, password });
    return persistSession(res.data.user, rememberMe, res.data.token);
  };

  const loginSimulated = (demoUser: AuthUser, rememberMe = true) => {
    return persistSession({ ...demoUser, isSimulated: true }, rememberMe, null);
  };

  const register = async (payload: Record<string, unknown>, rememberMe = true) => {
    const res = await api.post('/auth/register', payload);
    return persistSession(res.data.user, rememberMe, res.data.token);
  };

  const logout = () => {
    localStorage.removeItem('supportx_token');
    localStorage.removeItem('supportx_user');
    sessionStorage.removeItem('supportx_user');
    setUser(null);
  };

  const isStaff = Boolean(user && ['support_agent', 'sales_rep', 'admin'].includes(user.role));

  return (
    <AuthContext.Provider value={{ user, loading, login, loginSimulated, register, logout, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
