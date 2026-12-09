import { useDialog, closeOnBackdrop } from '../../hooks/useDialog.js';

// Pengganti confirm() bawaan browser: berbahasa Indonesia, fokus terkunci, Esc = batal.
// Fokus awal di tombol Batal (pilihan aman), bukan di tombol yang menghapus.
export default function ConfirmDialog({
  title, children, confirmLabel = 'Hapus', cancelLabel = 'Batal', busy = false, danger = true, onConfirm, onCancel,
}) {
  const ref = useDialog(onCancel);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onMouseDown={closeOnBackdrop(onCancel)}>
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc"
        className="w-full max-w-sm rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:p-6">
        <h2 id="confirm-title" className="text-lg font-bold">{title}</h2>
        <div id="confirm-desc" className="mt-1.5 text-sm text-muted">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="ub-btn-secondary min-h-[44px]">{cancelLabel}</button>
          <button type="button" onClick={onConfirm} disabled={busy}
            className={`ub-btn min-h-[44px] text-white hover:brightness-90 ${danger ? 'bg-loss-strong' : 'bg-brand-action'}`}>
            {busy ? 'Memproses…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
