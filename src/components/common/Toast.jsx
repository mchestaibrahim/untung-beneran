import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (message, type = 'success') => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t, { id, message, type }]);
      // Error tetap tampil sampai ditutup, supaya tidak terlewat saat pengguna sedang melayani pembeli.
      if (type !== 'error') setTimeout(() => remove(id), 3500);
    },
    [remove]
  );

  const api = {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error'),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* HP: muncul di atas layar, jadi tidak menutupi tombol Simpan di sheet atau tombol yang menempel di bawah. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-4 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-auto sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-xl py-1.5 pl-4 pr-1.5 text-sm text-white shadow-card ${
              t.type === 'error' ? 'bg-loss-strong' : 'bg-profit-strong'
            }`}
          >
            {t.type === 'error'
              ? <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
              : <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />}
            <span className="flex-1 py-1.5">
              <span className="sr-only">{t.type === 'error' ? 'Gagal: ' : 'Berhasil: '}</span>
              {t.message}
            </span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              aria-label="Tutup pemberitahuan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg opacity-80 hover:bg-white/15 hover:opacity-100"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipakai di dalam ToastProvider');
  return ctx;
}
