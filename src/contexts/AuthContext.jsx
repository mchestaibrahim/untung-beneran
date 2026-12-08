import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthChange, signIn, signOut, signUp } from '../services/authService.js';
import { getBusiness } from '../services/businessService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshBusiness = useCallback(async () => {
    try {
      const biz = await getBusiness();
      setBusiness(biz);
      return biz;
    } catch {
      setBusiness(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    // onAuthChange juga terpicu sekali saat awal (INITIAL_SESSION), jadi cukup ini.
    // PENTING: jangan await query Supabase langsung di dalam callback auth --
    // supabase-js memegang kunci auth selama callback berjalan, sehingga query
    // yang butuh sesi akan menunggu selamanya (loading tak berujung).
    // Karena itu query data usaha ditunda ke luar callback dengan setTimeout.
    const sub = onAuthChange((s) => {
      if (!active) return;
      setSession(s);
      setTimeout(async () => {
        if (!active) return;
        if (s) await refreshBusiness();
        else setBusiness(null);
        if (active) setLoading(false);
      }, 0);
    });

    return () => {
      active = false;
      sub?.unsubscribe?.();
    };
  }, [refreshBusiness]);

  const value = {
    session,
    user: session?.user ?? null,
    business,
    loading,
    refreshBusiness,
    login: async (email, password) => {
      const data = await signIn(email, password);
      await refreshBusiness();
      return data;
    },
    register: (email, password) => signUp(email, password),
    logout: async () => {
      await signOut();
      setBusiness(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
