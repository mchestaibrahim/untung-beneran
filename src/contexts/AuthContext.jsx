import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthChange, signIn, signOut, signUp } from '../services/authService.js';
import { getBusiness } from '../services/businessService.js';

const AuthContext = createContext(null);

/**
 * Pertahankan objek usaha lama bila isinya sama. Event auth (refresh token tiap jam, fokus tab,
 * login di tab lain) memanggil refreshBusiness(); tanpa ini setiap event membuat objek baru,
 * memicu ulang efek pemuat data di halaman, dan menutup form yang sedang terbuka.
 */
export function mergeBusiness(prev, next) {
  if (!next) return null;
  if (!prev || prev.id !== next.id) return next;
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const k of keys) {
    if (JSON.stringify(prev[k]) !== JSON.stringify(next[k])) return next;
  }
  return prev;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const businessRef = useRef(null);

  const refreshBusiness = useCallback(async () => {
    try {
      const biz = await getBusiness();
      const merged = mergeBusiness(businessRef.current, biz);
      businessRef.current = merged;
      setBusiness(merged);
      return merged;
    } catch {
      // Gagal sesaat (mis. sinyal putus saat token diperbarui): pertahankan data usaha yang ada.
      // Mengosongkannya akan melempar pengguna ke halaman Onboarding.
      return businessRef.current;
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
        else { businessRef.current = null; setBusiness(null); }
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
      businessRef.current = null;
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
