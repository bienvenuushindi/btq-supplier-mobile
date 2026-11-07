import React, {createContext, PropsWithChildren, useContext, useEffect, useState} from 'react';
import {apiRequest, endpoints, login as apiLogin, setApiToken, setUnauthorizedHandler} from '@/lib/api';
import {deleteAccessToken, getAccessToken, setAccessToken} from '@/lib/token-storage';
import type {User} from '@/types';

type AuthValue = {user: User | null; token: string | null; loading: boolean; signIn: (email: string, password: string) => Promise<void>; acceptTerms: () => Promise<void>; signOut: () => void};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({children}: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { setApiToken(token); }, [token]);
  useEffect(() => {
    setUnauthorizedHandler(() => { void deleteAccessToken(); setToken(null); setUser(null); });
    return () => setUnauthorizedHandler(null);
  }, []);
  useEffect(() => {
    const restore = async () => {
      try {
        const savedToken = await getAccessToken();
        if (!savedToken) return;
        setToken(savedToken); setApiToken(savedToken);
        setUser(await apiRequest<User>(endpoints.currentUser));
      } catch {
        await deleteAccessToken();
      } finally { setLoading(false); }
    };
    restore();
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const result = await apiLogin(email.trim(), password);
      setToken(result.token);
      setApiToken(result.token);
      await setAccessToken(result.token);
      const currentUser = await apiRequest<User>(endpoints.currentUser).catch(() => result.user);
      setUser(currentUser);
    } finally { setLoading(false); }
  };

  const acceptTerms = async () => {
    const acceptedUser = await apiRequest<User>(endpoints.acceptTerms, {method: 'POST', body: JSON.stringify({})});
    setUser(acceptedUser);
  };

  const signOut = () => { void deleteAccessToken(); setApiToken(null); setToken(null); setUser(null); };
  return <AuthContext.Provider value={{user, token, loading, signIn, acceptTerms, signOut}}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
