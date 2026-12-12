import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertTriangle, Trash2, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  // Toast urungkan yang masih tampil per grup (mis. 'transaksi'), untuk digabung (L6).
  const undoGroups = useRef(new Map());

  const remove = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    for (const [g, entry] of undoGroups.current) if (entry.id === id) undoGroups.current.delete(g);
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const arm = useCallback((id, ms) => {
    clearTimeout(timers.current.get(id));
    timers.current.set(id, setTimeout(() => remove(id), ms));
  }, [remove]);

  const push = useCallback(
    (message, type = 'success', { action, ms = 3500, hold, resume } = {}) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t, { id, message, type, action, ms, hold, resume }]);
      // Error tetap tampil sampai ditutup, supaya tidak terlewat saat pengguna sedang melayani pembeli.
      if (type !== 'error') arm(id, ms);
      return id;
    },
    [arm]
  );

  // H3 + L6: "... akan terhapus · Urungkan", tampil selama waktu urungkan (ms). Fokus pindah ke
  // "Urungkan": tombol hapus ikut hilang bersama barisnya, jadi tanpa ini fokus keyboard jatuh ke awal
  // halaman. Dengan `group`, hapus berikutnya selagi toast masih tampil digabung jadi satu toast
  // ("2 transaksi akan terhapus"): maks satu toast urungkan per grup, Urungkan membatalkan semuanya,
  // dan `extend` tiap hapus dipanggil supaya tenggat semuanya sama dengan toast.
  const undo = (message, onUndo, ms, { group, plural, extend, pause } = {}) => {
    const existing = group && undoGroups.current.get(group);
    if (existing) {
      existing.count += 1;
      existing.undos.push(onUndo);
      existing.extends.push(extend);
      existing.pauses.push(pause);
      existing.extends.forEach((fn) => fn?.());
      const undoAll = () => existing.undos.forEach((fn) => fn());
      setToasts((t) => t.map((x) => (x.id === existing.id
        ? { ...x, message: plural ? plural(existing.count) : message, action: { ...x.action, onClick: undoAll } }
        : x)));
      arm(existing.id, ms);
      return;
    }
    const entry = { count: 1, undos: [onUndo], extends: [extend], pauses: [pause] };
    // Disorot atau dipakai keyboard: waktu berhenti; dilepas: hitung ulang penuh. Hanya bila hapusnya
    // juga bisa ditahan (`pause`), supaya toast tidak menjanjikan Urungkan yang sudah terkirim.
    const hold = () => { clearTimeout(timers.current.get(entry.id)); entry.pauses.forEach((fn) => fn?.()); };
    const resume = () => { entry.extends.forEach((fn) => fn?.()); arm(entry.id, ms); };
    entry.id = push(message, 'undo', {
      action: { label: 'Urungkan', onClick: () => entry.undos.forEach((fn) => fn()), focus: true }, ms,
      ...(pause ? { hold, resume } : {}),
    });
    if (group) undoGroups.current.set(group, entry);
  };

  const api = {
    success: (m) => push(m, 'success'),
    // retry: tombol "Coba lagi" di pesan error (mis. gagal simpan karena jaringan).
    error: (m, retry) => push(m, 'error', retry ? { action: { label: 'Coba lagi', onClick: retry } } : undefined),
    undo,
  };

  // Menutup toast yang sedang ditahan harus melanjutkan hitungan hapusnya, bukan menggantungnya.
  const close = (id) => { toasts.find((x) => x.id === id)?.resume?.(); remove(id); };
  const byType = (pred) => toasts.filter(pred).map((t) => <ToastItem key={t.id} t={t} onClose={close} />);
  // F12: toast urungkan dari grup berbeda (mis. produk + kanal) bisa menumpuk ke zona jempol tombol
  // lengket. Render hanya 2 terbaru; selebihnya tetap aktif (bisa diurungkan sampai timernya habis),
  // hanya tidak ikut ditumpuk ke bawah menutupi tombol utama.
  const undoToasts = toasts.filter((t) => t.type === 'undo').slice(-2).map((t) => <ToastItem key={t.id} t={t} onClose={close} />);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* Desktop: pojok kanan ATAS, supaya tidak menutupi tombol aksi baris (⋯) di kanan bawah daftar.
          HP: sukses & error di atas (tidak menutupi Simpan di sheet); toast urungkan di bawah, tepat di
          atas tombol yang menempel (jangkauan jempol). Error lewat role="alert", lainnya role="status". */}
      <div data-inert-exempt="" className="pointer-events-none fixed inset-x-4 top-4 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end">
        <div role="alert" className="flex w-full flex-col items-center gap-2 sm:items-end">
          {byType((t) => t.type === 'error')}
        </div>
        <div role="status" aria-live="polite" className="flex w-full flex-col items-center gap-2 sm:items-end">
          {byType((t) => t.type === 'success')}
        </div>
        <div role="status" aria-live="polite"
          className="fixed inset-x-4 bottom-28 flex flex-col items-center gap-2 sm:static sm:inset-auto sm:bottom-auto sm:w-full sm:items-end">
          {undoToasts}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

const PREFIX = { error: 'Gagal: ', success: 'Berhasil: ', undo: 'Dihapus: ' };

function ToastItem({ t, onClose }) {
  const error = t.type === 'error';
  const Icon = error ? AlertTriangle : t.type === 'undo' ? Trash2 : CheckCircle2;
  return (
    <div onPointerEnter={t.hold} onPointerLeave={t.resume} onKeyDown={t.hold}
      onBlur={t.resume && ((e) => { if (!e.currentTarget.contains(e.relatedTarget)) t.resume(); })}
      className={`pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-xl py-1.5 pl-4 pr-1.5 text-sm text-white shadow-card ${
      error ? 'bg-loss-strong' : t.type === 'undo' ? 'bg-ink' : 'bg-profit-strong'
    }`}>
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      <span className="flex-1 py-1.5">
        <span className="sr-only">{PREFIX[t.type]}</span>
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
