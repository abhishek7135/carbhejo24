import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import type { CurrentUser } from '@carbhejo/shared';

import { endpoints, getAccessToken, setAccessToken } from './api';

interface AuthContextValue {
  user: CurrentUser | null;
  accessToken: string | null;
  loading: boolean;
  login: (payload: { email: string; password: string }) => Promise<any>;
  register: (payload: { name: string; email: string; password: string; companyName: string }) => Promise<any>;
  verifyOtp: (payload: { email: string; code: string }) => Promise<void>;
  acceptInvitation: (payload: { token: string; name: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const accessToken = getAccessToken();

  const refreshProfile = async () => {
    if (!getAccessToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const response = await endpoints.auth.me();
      setUser(response.user);
    } catch (_error) {
      setAccessToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshProfile();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      loading,
      login: async (payload) => {
        const response = await endpoints.auth.login(payload);
        if (response.accessToken) {
          setAccessToken(response.accessToken);
          setUser(response.user);
        }
        return response;
      },
      register: async (payload) => endpoints.auth.register(payload),
      verifyOtp: async (payload) => {
        const response = await endpoints.auth.verifyOtp(payload);
        setAccessToken(response.accessToken);
        setUser(response.user);
      },
      acceptInvitation: async (payload) => {
        const response = await endpoints.auth.acceptInvitation(payload);
        setAccessToken(response.accessToken);
        setUser(response.user);
      },
      logout: async () => {
        await endpoints.auth.logout();
        setAccessToken(null);
        setUser(null);
      },
      refreshProfile,
    }),
    [accessToken, loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
