import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, logout as requestLogout } from '../api/auth';
import { useToast } from './ToastContext';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const current = await getCurrentUser();
      setUser(current);
      return current;
    } catch (error) {
      setUser(null);
      addToast(error.message || "We couldn't bring this page in. Give it another try.", 'urgent');
      return null;
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  const logout = useCallback(async () => {
    await requestLogout();
    return refresh();
  }, [refresh]);

  useEffect(() => { refresh(); }, [refresh]);
  const value = useMemo(() => ({ user, isAdmin: user?.role === 'admin', loading, refresh, logout }), [user, loading, refresh, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
