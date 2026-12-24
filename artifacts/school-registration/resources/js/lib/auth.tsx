import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, tokenStore } from './api';
import type { User } from './types';
import ErrorMessage from '../components/ErrorMessage';

type Auth = { user: User | null; login: (email: string, password: string) => Promise<User>; logout: () => Promise<void> };
const AuthContext = createContext<Auth | null>(null);

export const homeFor = (user: User) => (user.role === 'school' ? '/school' : '/guardian');

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => tokenStore.get() !== null);
  const [error, setError] = useState<ApiError>();

  useEffect(() => {
    if (!tokenStore.get()) return;
    api<User>('/me').then(setUser).catch(setError).finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const result = await api<{ token: string; user: User }>('/login', { method: 'POST', body: { email, password } });
    tokenStore.set(result.token);
    setError(undefined);
    setUser(result.user);
    return result.user;
  };

  const logout = async () => {
    try {
      await api('/logout', { method: 'POST' });
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  };

  if (loading) return <p className="page muted">جارٍ التحميل...</p>;
  if (error && !user && tokenStore.get()) return <div className="page"><ErrorMessage error={error} /></div>;

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth outside AuthProvider');
  return auth;
}
