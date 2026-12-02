import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredSession, setStoredSession } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getStoredSession());
  const [loading, setLoading] = useState(Boolean(getStoredSession()?.token));

  const saveSession = useCallback((nextSession) => {
    setStoredSession(nextSession);
    setSession(nextSession);
  }, []);

  const logout = useCallback(() => {
    setStoredSession(null);
    setSession(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const current = getStoredSession();
    if (!current?.token) {
      setLoading(false);
      return null;
    }
    try {
      const resp = await apiRequest('/api/auth/me', { token: current.token });
      const updated = {
        token: current.token,
        user: resp.data.user,
        agentProfile: resp.data.agentProfile || current.agentProfile || null,
      };
      saveSession(updated);
      setLoading(false);
      return updated;
    } catch {
      logout();
      setLoading(false);
      return null;
    }
  }, [logout, saveSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user || null,
        token: session?.token || null,
        agentProfile: session?.agentProfile || null,
        loading,
        saveSession,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
