import { useDialog, closeOnBackdrop } from '../../hooks/useDialog.js';

// iOS 18 Alert Dialog: frosted card rounded-[14px], centered title & message,
// separated by hairline dividers, system blue cancel, system red destructive.
export default function ConfirmDialog({
  title, children, confirmLabel = 'Hapus', cancelLabel = 'Batal', busy = false, danger = true, onConfirm, onCancel,
}) {
  const ref = useDialog(onCancel);
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-6 backdrop-blur-xs"
      onMouseDown={closeOnBackdrop(onCancel)}
    >
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="ios-glass ub-pop w-full max-w-[280px] overflow-hidden rounded-alert text-center text-ink shadow-popover sm:max-w-[300px]"
      >
        <div className="px-4 pb-4 pt-5">
          <h2 id="confirm-title" className="text-[17px] font-semibold leading-snug text-ink">{title}</h2>
          <div id="confirm-desc" className="mt-1.5 text-[13px] leading-relaxed text-muted">{children}</div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-line border-t border-line">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-3 py-2.5 text-[17px] font-normal text-accent transition-colors active:bg-black/5"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`min-h-[44px] px-3 py-2.5 text-[17px] font-semibold transition-colors active:bg-black/5 disabled:opacity-40 ${
              danger ? 'text-loss' : 'text-accent'
            }`}
          >
            {busy ? 'Memproses…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
