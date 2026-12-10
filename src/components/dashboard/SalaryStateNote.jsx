import { Link } from 'react-router-dom';
import { Info, ArrowRight } from 'lucide-react';
import { formatRupiah } from '../../utils/currency.js';

// Kondisi Gaji Aman: 'open' | 'low' (< 10% jatah) | 'empty' | 'none' (belum ada untung).
export function salaryStateOf({ salaryAlloc, safe }) {
  if (salaryAlloc <= 0) return 'none';
  if (safe <= 0) return 'empty';
  if (safe < salaryAlloc * 0.1) return 'low';
  return 'open';
}

// Baris penjelasan untuk kondisi yang perlu tindakan, dipakai di Ringkasan dan Dompet.
// Garis kiri kuning = peringatan (hampir/sudah habis); garis netral = belum ada untung.
// `canRecord`: tampilkan ajakan mencatat penjualan (hanya bulan berjalan).
export default function SalaryStateNote({ state, safe, salaryAlloc, canRecord = true, tone = 'light' }) {
  if (state === 'open') return null;
  const copy = {
    low: {
      title: 'Gaji Aman tinggal sedikit',
      body: <>Tersisa <b className="tabular-nums">{formatRupiah(safe)}</b> dari jatah gaji <span className="tabular-nums">{formatRupiah(salaryAlloc)}</span>. Jatah bertambah otomatis setiap ada untung baru.</>,
    },
    empty: {
      title: 'Gaji Aman bulan ini sudah habis',
      body: <>Seluruh jatah gaji <span className="tabular-nums">{formatRupiah(salaryAlloc)}</span> sudah diambil. Sisa untung tetap untuk usaha dan dana cadangan.</>,
    },
    none: {
      title: 'Belum ada untung untuk dibagi',
      body: <>Gaji Aman dihitung dari untung bersih, bukan dari omzet. Selama belum ada untung, belum ada gaji yang aman diambil.</>,
    },
  }[state];
  const warn = state !== 'none';
  // K13: baris peringatan dengan garis kiri, bukan kotak kedua di dalam kartu (nested card).
  const surface = tone === 'dark'
    ? 'border-white/50 text-white'
    : warn ? 'border-warning text-ink' : 'border-line text-ink';
  return (
    <div className={`flex gap-3 border-l-4 py-0.5 pl-3 text-sm ${surface}`}>
      <Info size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${tone === 'dark' ? 'text-white' : warn ? 'text-warning' : 'text-muted'}`} />
      <div className="min-w-0">
        <p className="font-bold">{copy.title}</p>
        <p className={`mt-0.5 ${tone === 'dark' ? 'text-white/90' : 'text-muted'}`}>{copy.body}</p>
        {canRecord && (
          <Link to="/penjualan?baru=1"
            className={`mt-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold hover:underline ${tone === 'dark' ? 'text-brand-light' : 'text-brand'}`}>
            Catat penjualan untuk menambah jatah <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
