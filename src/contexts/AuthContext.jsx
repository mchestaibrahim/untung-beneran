import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

const AuthContext = createContext(null);

// Fase 4: Supabase (±60 KB gzip) dimuat dinamis, bukan bagian dari unduhan awal. Landing tampil
// tanpa menunggunya; status login menyusul. Halaman yang butuh login tetap menunggu `loading`.
const loadAuth = () => import('../services/authService.js');
const loadBusiness = () => import('../services/businessService.js');
const loadSurvey = () => import('../services/surveyService.js');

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
  // null = belum diketahui (masih memuat / belum ada usaha); true/false = status survey.
  const [surveyDone, setSurveyDone] = useState(null);
  const [loading, setLoading] = useState(true);
  const businessRef = useRef(null);

  // Status survey dipakai routing untuk mengarahkan pengguna baru ke /survey
  // satu kali. Dipisah dari refreshBusiness supaya bisa dipanggil ulang sendiri
  // (mis. setelah survey selesai) tanpa memuat ulang objek usaha.
  const refreshSurvey = useCallback(async (biz = businessRef.current) => {
    if (!biz?.id) { setSurveyDone(null); return null; }
    try {
      const { hasCompletedSurvey } = await loadSurvey();
      const done = await hasCompletedSurvey(biz.id);
      setSurveyDone(done);
      return done;
    } catch {
      // Gagal sesaat: jangan paksa pengguna ke survey karena error jaringan.
      // Anggap sudah selesai agar tidak menghalangi akses; dicek ulang nanti.
      setSurveyDone(true);
      return true;
    }
  }, []);

  const refreshBusiness = useCallback(async () => {
    try {
      const { getBusiness } = await loadBusiness();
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
    let sub = null;
    loadAuth().then(({ onAuthChange }) => {
      if (!active) return;
      sub = onAuthChange((s) => {
        if (!active) return;
        setSession(s);
        setTimeout(async () => {
          if (!active) return;
          if (s) {
            const biz = await refreshBusiness();
            if (active) await refreshSurvey(biz);
          } else {
            businessRef.current = null; setBusiness(null); setSurveyDone(null);
          }
          if (active) setLoading(false);
        }, 0);
      });
    }).catch(() => {
      // Potongan kode gagal diunduh (mis. offline saat pertama buka): anggap belum login,
      // jangan biarkan halaman menunggu selamanya.
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      sub?.unsubscribe?.();
    };
  }, [refreshBusiness, refreshSurvey]);

  const value = {
    session,
    user: session?.user ?? null,
    business,
    surveyDone,
    loading,
    refreshBusiness,
    refreshSurvey,
    login: async (email, password) => {
      const { signIn } = await loadAuth();
      const data = await signIn(email, password);
      const biz = await refreshBusiness();
      await refreshSurvey(biz);
      return data;
    },
    register: async (email, password) => (await loadAuth()).signUp(email, password),
    logout: async () => {
      const { signOut } = await loadAuth();
      await signOut();
      businessRef.current = null;
      setBusiness(null);
      setSurveyDone(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
