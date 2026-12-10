import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (message, type = 'success', { action, ms = 3500 } = {}) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t, { id, message, type, action }]);
      // Error tetap tampil sampai ditutup, supaya tidak terlewat saat pengguna sedang melayani pembeli.
      if (type !== 'error') setTimeout(() => remove(id), ms);
    },
    [remove]
  );

  const api = {
    success: (m) => push(m, 'success'),
    // retry: tombol "Coba lagi" di pesan error (mis. gagal simpan karena jaringan).
    error: (m, retry) => push(m, 'error', retry ? { action: { label: 'Coba lagi', onClick: retry } } : undefined),
    // H3: "Penjualan dihapus · Urungkan". Tampil selama waktu urungkan (ms), lalu hilang sendiri.
    // Fokus pindah ke "Urungkan": tombol hapus yang ditekan ikut hilang bersama barisnya, jadi tanpa ini
    // fokus keyboard jatuh ke awal halaman dan "Urungkan" sulit dicapai dalam 6 detik.
    undo: (m, onUndo, ms) => push(m, 'success', { action: { label: 'Urungkan', onClick: onUndo, focus: true }, ms }),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* HP: muncul di atas layar, jadi tidak menutupi tombol Simpan di sheet atau tombol yang menempel di bawah.
          Dua wilayah pengumuman: error lewat role="alert" (langsung dibacakan), sukses lewat role="status" (sopan). */}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-auto sm:items-end">
        <div role="alert" className="flex w-full flex-col items-center gap-2 sm:items-end">
          {toasts.filter((t) => t.type === 'error').map((t) => <ToastItem key={t.id} t={t} onClose={remove} />)}
        </div>
        <div role="status" aria-live="polite" className="flex w-full flex-col items-center gap-2 sm:items-end">
          {toasts.filter((t) => t.type !== 'error').map((t) => <ToastItem key={t.id} t={t} onClose={remove} />)}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ t, onClose }) {
  const error = t.type === 'error';
  return (
    <div className={`pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-xl py-1.5 pl-4 pr-1.5 text-sm text-white shadow-card ${
      error ? 'bg-loss-strong' : 'bg-profit-strong'
    }`}>
      {error
        ? <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
        : <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />}
      <span className="flex-1 py-1.5">
        <span className="sr-only">{error ? 'Gagal: ' : 'Berhasil: '}</span>
        {t.message}
      </span>
      {t.action && (
        <button type="button" onClick={() => { t.action.onClick(); onClose(t.id); }} autoFocus={t.action.focus}
          className="min-h-[44px] shrink-0 rounded-lg px-3 font-semibold underline underline-offset-2 hover:bg-white/15">
          {t.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onClose(t.id)}
        aria-label="Tutup pemberitahuan"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg opacity-80 hover:bg-white/15 hover:opacity-100"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipakai di dalam ToastProvider');
  return ctx;
}
