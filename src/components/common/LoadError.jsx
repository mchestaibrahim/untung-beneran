import { RefreshCw } from 'lucide-react';

// Gagal memuat data: tampilkan pesan + coba lagi, jangan kosong/Rp0 seolah data asli.
export default function LoadError({ message, onRetry }) {
  return (
    <section className="ub-card p-5 sm:p-6" role="alert">
      <h2 className="text-lg font-bold">Data belum bisa dimuat</h2>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <button type="button" onClick={onRetry} className="ub-btn-primary mt-4 min-h-[44px]">
        <RefreshCw size={16} aria-hidden="true" /> Coba lagi
      </button>
    </section>
  );
}
