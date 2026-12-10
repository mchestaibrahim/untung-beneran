/** @type {import('tailwindcss').Config} */

// ── Dunia visual: "Sambal Matah" ──────────────────────────────────────────
// Hangat & berani tapi profesional. Latar linen hangat, tinta cokelat gelap,
// aksen terracotta (brand), untung emerald, peringatan kunyit, rugi merah ceri.
//
// Warna ISIAN (bar, tint pill, ikon) memakai nada DEFAULT yang lebih terang.
// Warna TEKS memakai varian "strong" yang lebih gelap agar lolos WCAG AA
// (>= 4.5:1) di atas putih, linen, dan tint 10% warna mana pun.
// Diukur di atas putih: brand 4.9+, profit 5.0+, warning 5.6+, loss 6.4+, muted 4.7+.
const strong = {
  brand: '#9A3412',   // terracotta gelap untuk teks  (#C2410C hanya 4.0:1)
  profit: '#047857',  // emerald
  warning: '#854D0E', // kunyit gelap
  loss: '#BE123C',    // merah ceri
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Identitas: terracotta. Dipakai untuk aksi utama, logo, highlight.
        // action: isi tombol bertulisan putih (#EA580C + putih hanya 3,6:1; #C2410C ≈ 5,2:1).
        // light: aksen terracotta muda khusus di atas permukaan gelap (ink), mis. kata kunci judul.
        brand: { DEFAULT: '#EA580C', action: '#C2410C', strong: strong.brand, deep: '#7C2D12', light: '#FDBA74' },
        // Status (selalu didampingi teks/ikon, bukan warna saja).
        profit: { DEFAULT: '#10B981', strong: strong.profit }, // untung
        loss: { DEFAULT: '#E11D48', strong: strong.loss },     // rugi
        warning: { DEFAULT: '#F59E0B', strong: strong.warning }, // peringatan
        // Aksen pendukung: biru laut dalam (nuansa tema lomba "the Deep").
        ocean: { DEFAULT: '#0E7490', strong: '#115E67' },
        // Permukaan & teks.
        canvas: '#FBF3EC',  // linen hangat (latar aplikasi)
        surface: '#FFFFFF', // kartu
        ink: '#2A1711',     // teks utama (cokelat gelap, bukan hitam netral)
        muted: '#7E604E',   // teks sekunder hangat (5.2:1 di linen, 5.7:1 di putih)
        line: '#EADBCE',    // garis/pembatas hangat
        // Keluarga biaya per kanal (netral bertingkat) dan pembagian untung. Lihat DESIGN.md.
        cost: { modal: '#5E473C', komisi: '#9A8172', biaya: '#C9B3A3', promo: '#E2D3C6' },
        // Pembagian untung. salary = ungu, dipakai HANYA untuk gaji (bukan brand/aksi/fokus);
        // ≥ 3:1 di atas putih (Ringkasan) dan cokelat tinta (Dompet). reserve = slate, business = laut.
        // "Gaji sudah diambil" = garis dari warna gaji (TAKEN_STRIPE di ProfitPanel), bukan isian.
        alloc: { salary: '#8B5CF6', taken: '#F2C4A6', reserve: '#475569', business: '#0E7490' },
      },
      // text-brand / text-profit / text-warning / text-loss otomatis varian gelap.
      // Ditulis sebagai objek agar text-*-strong tetap ada (string polos menimpa seluruh grup).
      textColor: Object.fromEntries(
        Object.entries(strong).map(([k, v]) => [k, { DEFAULT: v, strong: v }]),
      ),
      borderRadius: {
        card: '1.25rem',
        pill: '999px',
      },
      boxShadow: {
        // Bayangan hangat (bukan abu-abu) dengan offset + blur lembut.
        card: '0 1px 2px rgba(74,34,18,0.05), 0 8px 24px -8px rgba(74,34,18,0.10)',
        'card-lg': '0 2px 4px rgba(74,34,18,0.06), 0 16px 40px -12px rgba(74,34,18,0.16)',
        // Tombol utama: bayangan netral (tinta hangat), bukan pendar oranye #ea580c (detector dark-glow).
        pop: '0 1px 2px rgba(74,34,18,0.10), 0 6px 16px -6px rgba(74,34,18,0.22)',
      },
      fontFamily: {
        sans: ['Manrope', 'Manrope Fallback', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
