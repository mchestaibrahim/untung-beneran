import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import CalcExplainer from '../components/common/CalcExplainer.jsx';
import { resetTour } from '../components/dashboard/DashboardTour.jsx';
import { formatRupiah, formatPercent } from '../utils/currency.js';
import { calculateChannelProfit } from '../utils/calculations.js';
import { EXAMPLE } from '../data/example.js';

// H10: bantuan ringkas. Arti tiap angka, satu contoh hitungan (dihitung rumus aplikasi, bukan
// ditulis tangan), dan FAQ seputar komisi platform. Tanpa angka komisi resmi aplikasi: itu bisa
// berubah, jadi pengguna diarahkan mengecek di aplikasi mitranya sendiri.

const TERMS = [
  ['Omzet', 'Semua uang dari penjualan sebelum dipotong apa pun: jumlah porsi × harga jual.'],
  ['Untung bersih', 'Omzet dikurangi modal bahan, komisi aplikasi, kemasan, dan promo yang kamu tanggung. Ini uang yang benar-benar jadi milik usaha.'],
  ['Margin', 'Bagian omzet yang jadi untung, dalam persen. Margin 20% artinya dari setiap Rp 10.000 omzet, Rp 2.000 jadi untung.'],
  ['Modal bahan (HPP)', 'Harga Pokok Penjualan: biaya bahan untuk satu porsi, dihitung dari harga tiap bahan dikali takarannya.'],
  ['Jatah gaji', 'Persen untung bersih yang memang disiapkan untuk gaji pemilik. Persennya kamu atur di Pengaturan.'],
  ['Gaji Aman', 'Jatah gaji dikurangi yang sudah kamu ambil bulan ini. Selama tidak lewat angka ini, modal usaha tidak terpakai untuk gaji.'],
  ['Dana cadangan', 'Persen untung yang disisihkan untuk keadaan darurat usaha, mis. alat rusak atau bulan sepi.'],
  ['Sisa untuk usaha', 'Untung bersih setelah dana cadangan dan jatah gaji. Untuk belanja bahan dan modal berikutnya.'],
];

const FAQ = [
  ['Berapa komisi GoFood, GrabFood, atau ShopeeFood?',
    'Berbeda per aplikasi, per jenis kemitraan, dan bisa berubah sewaktu-waktu. Cek angka yang berlaku untukmu di aplikasi mitra (mis. GoBiz, GrabMerchant, Shopee Partner), lalu isi di halaman Kanal Penjualan.'],
  ['Komisi dihitung dari angka apa?',
    'Dari harga jual per porsi di kanal itu. Contoh: harga Rp 20.000 dengan komisi 20% berarti terpotong Rp 4.000 per porsi.'],
  ['Harga di aplikasi beda dengan harga di toko. Bagaimana?',
    'Di halaman Produk, atur harga khusus per kanal. Form penjualan otomatis memakai harga kanal yang dipilih, dan tetap bisa kamu ubah per transaksi.'],
  ['Promo mana yang perlu dicatat?',
    'Hanya promo yang ditanggung kamu (mis. potongan yang dipotong dari pendapatanmu). Promo yang dibayar aplikasi tidak mengurangi untungmu, jadi tidak perlu diisi.'],
  ['Kenapa Gaji Aman bisa Rp 0 padahal omzet besar?',
    'Gaji Aman dihitung dari untung bersih, bukan omzet. Kalau biaya kanal dan modal bahan memakan hampir semua omzet, atau jatah gaji bulan ini sudah diambil, Gaji Aman akan kecil atau nol.'],
  ['Kalau harga bahan naik, apakah riwayat lama ikut berubah?',
    'Tidak. Setiap penjualan menyimpan modal bahan dan biaya kanal saat itu, jadi untung di riwayat tetap sesuai keadaan waktu transaksi.'],
];

export default function HelpPage() {
  const { business } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // F-help: dibuka lewat "?" di Ringkasan (mis. /bantuan#help-terms) -> gulir ke bagiannya.
  useEffect(() => {
    const id = location.hash.replace('#', '');
    if (!id) return;
    const el = document.getElementById(id);
    if (el) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }, [location.hash]);
  const net = calculateChannelProfit(EXAMPLE);
  const commission = Math.round(EXAMPLE.sellingPrice * EXAMPLE.commissionRate);
  const rows = [
    ['Harga jual', EXAMPLE.sellingPrice, false],
    ['Modal bahan (HPP)', EXAMPLE.hpp, true],
    [`Komisi aplikasi ${formatPercent(EXAMPLE.commissionRate)}`, commission, true],
    ['Kemasan', EXAMPLE.packagingCost, true],
    ['Promo ditanggung kamu', EXAMPLE.sellerPromotion, true],
  ];

  const replayTour = () => { resetTour(business?.id); navigate('/dashboard'); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bantuan</h1>
          <p className="text-sm text-muted">Arti tiap angka, contoh hitungan, dan pertanyaan yang sering muncul.</p>
        </div>
        <button type="button" onClick={replayTour} className="ub-btn-secondary min-h-[44px]">
          <PlayCircle size={18} aria-hidden="true" /> Ulangi tur Ringkasan
        </button>
      </div>

      <section className="ub-card p-5 sm:p-6" aria-labelledby="help-terms">
        <h2 id="help-terms" className="text-lg font-bold">Arti tiap angka</h2>
        <dl className="mt-3 divide-y divide-line">
          {TERMS.map(([t, d]) => (
            <div key={t} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
              <dt className="font-semibold text-ink">{t}</dt>
              {/* F16: text-wrap pretty menghindari baris tunggal "yatim" saat teks reflow. */}
              <dd className="text-sm text-muted [text-wrap:pretty]">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="ub-card p-5 sm:p-6" aria-labelledby="help-example">
          <h2 id="help-example" className="text-lg font-bold">Contoh hitungan satu porsi</h2>
          <p className="mt-1 text-sm text-muted">Contoh lewat aplikasi pesan-antar. Angkanya dihitung rumus yang sama dengan aplikasi.</p>
          <dl className="mt-4 space-y-2 text-sm">
            {rows.map(([label, v, minus]) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className={minus ? 'text-muted' : 'font-semibold text-ink'}>{label}</dt>
                <dd className={`tabular-nums ${minus ? 'text-muted' : 'font-semibold text-ink'}`}>{minus ? '−' : ''}{formatRupiah(v)}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
              <dt className="font-bold text-ink">Untung bersih</dt>
              <dd className="font-bold tabular-nums text-profit">{formatRupiah(net)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-muted">
            Dari {formatRupiah(EXAMPLE.sellingPrice)} omzet, yang jadi untung {formatPercent(net / EXAMPLE.sellingPrice, 1).replace('.', ',')}.
          </p>
        </section>

        <section className="ub-card p-5 text-sm sm:p-6" aria-labelledby="help-calc">
          <h2 id="help-calc" className="text-lg font-bold">Cara hitung pembagian untung</h2>
          <CalcExplainer className="mt-3"
            reservePct={business ? formatPercent(Number(business.reserve_percentage)) : ''}
            salaryPct={business ? formatPercent(Number(business.salary_percentage)) : ''} />
        </section>
      </div>

      <section className="ub-card p-5 sm:p-6" aria-labelledby="help-faq">
        <h2 id="help-faq" className="text-lg font-bold">Pertanyaan seputar komisi & harga</h2>
        <div className="mt-2 divide-y divide-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink">
                {q}
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="pb-3 text-sm text-muted [text-wrap:pretty]">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
