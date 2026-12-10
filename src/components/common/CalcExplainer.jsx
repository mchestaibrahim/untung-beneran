import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// H10: satu sumber rumus "cara hitung" dalam bahasa biasa, mengikuti RPC wallet_summary.
// Dipakai di Ringkasan, Dompet, dan halaman Bantuan supaya penjelasannya tidak bisa berbeda.
// reservePct / salaryPct: teks persen ("10%"), boleh kosong (mis. di Bantuan sebelum data dimuat).
export default function CalcExplainer({ reservePct, salaryPct, showSettingsLink = true, className = '' }) {
  return (
    <ul className={`space-y-2 text-muted ${className}`}>
      <li><b className="text-ink">Untung bersih</b> = omzet − modal bahan − komisi kanal − kemasan − promo yang kamu tanggung.</li>
      <li><b className="text-ink">Modal bahan (HPP)</b> = biaya bahan untuk satu porsi, dari harga tiap bahan dikali takarannya.</li>
      <li><b className="text-ink">Dana cadangan</b> = untung bersih × {reservePct || '% cadangan'}. Simpanan untuk keadaan darurat usaha.</li>
      <li><b className="text-ink">Jatah gaji</b> = untung bersih × {salaryPct || '% gaji'}. <b className="text-ink">Gaji Aman</b> = jatah gaji − yang sudah kamu ambil bulan ini.</li>
      <li><b className="text-ink">Sisa untuk usaha</b> = untung bersih − dana cadangan − jatah gaji. Untuk belanja bahan dan modal berikutnya.</li>
      {showSettingsLink && (
        <li>
          <Link to="/pengaturan" className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-brand hover:underline">
            Ubah persentase di Pengaturan <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </li>
      )}
    </ul>
  );
}
