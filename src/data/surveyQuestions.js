// Pertanyaan Smart Onboarding untuk pemilik UMKM. DATA saja (tanpa logika),
// supaya mudah ditinjau/diubah. Analisis jawaban -> rekomendasi ada di
// surveyService.js. Tiap pertanyaan punya `id` yang jadi kunci di objek jawaban.
//
// Pilihan "kendala" sengaja DIBATASI hanya yang punya fitur nyata di aplikasi
// (keputusan opsi b): tidak menawarkan hal yang belum bisa dibantu aplikasi.

export const BUSINESS_AGE_OPTIONS = [
  { value: 'baru', label: 'Baru mulai (< 6 bulan)' },
  { value: 'setahun', label: '6 bulan – 1 tahun' },
  { value: 'mapan', label: '1 – 3 tahun' },
  { value: 'lama', label: 'Lebih dari 3 tahun' },
];

export const CATEGORY_OPTIONS = [
  { value: 'makanan', label: 'Makanan' },
  { value: 'minuman', label: 'Minuman' },
  { value: 'jajanan', label: 'Jajanan / kudapan' },
  { value: 'katering', label: 'Katering / pesanan' },
  { value: 'lainnya', label: 'Lainnya' },
];

export const PRODUCT_COUNT_OPTIONS = [
  { value: 'sedikit', label: '1 – 5 produk' },
  { value: 'sedang', label: '6 – 20 produk' },
  { value: 'banyak', label: 'Lebih dari 20 produk' },
];

export const STOCK_OPTIONS = [
  { value: 'ingatan', label: 'Dihafal / ingatan' },
  { value: 'catatan', label: 'Dicatat manual (buku/HP)' },
  { value: 'belum', label: 'Belum dikelola' },
];

// Kendala: HANYA yang punya fitur nyata. featureKey menautkan ke peta fitur
// di surveyService.js. Pengguna boleh memilih lebih dari satu (prioritas
// rekomendasi mengikuti urutan pilih mereka).
export const KENDALA_OPTIONS = [
  { value: 'keuangan', label: 'Kesulitan mengelola keuangan', featureKey: 'dompet' },
  { value: 'tak_laku', label: 'Produk sering tidak terjual', featureKey: 'penjualan' },
  { value: 'kanal', label: 'Tidak tahu kanal mana paling untung', featureKey: 'kanal' },
  { value: 'hpp', label: 'Sulit menghitung modal / harga pokok', featureKey: 'produk' },
];

// Target pengembangan: ikut memengaruhi urutan rekomendasi.
export const TARGET_OPTIONS = [
  { value: 'untung', label: 'Menaikkan untung bersih', featureKey: 'dompet' },
  { value: 'penjualan', label: 'Menambah penjualan', featureKey: 'penjualan' },
  { value: 'efisien', label: 'Menekan biaya / lebih efisien', featureKey: 'kanal' },
  { value: 'rapi', label: 'Pembukuan lebih rapi', featureKey: 'produk' },
];

// Urutan tampil = urutan langkah form. `key` = id jawaban.
export const QUESTIONS = [
  { key: 'business_name', type: 'text', title: 'Apa nama usahamu?',
    hint: 'Boleh sama dengan yang kamu isi saat daftar. Bisa diubah kapan saja.',
    placeholder: 'mis. Dapur Bu Rini', required: true },
  { key: 'category', type: 'single', title: 'Usahamu masuk kategori apa?',
    options: CATEGORY_OPTIONS, required: true },
  { key: 'description', type: 'text', title: 'Produk apa yang kamu jual?',
    hint: 'Ceritakan singkat, mis. "ayam geprek dan es teh".',
    placeholder: 'mis. ayam geprek, es teh, kerupuk', required: false },
  { key: 'location', type: 'text', title: 'Di mana lokasi usahamu?',
    hint: 'Kota atau daerah saja cukup.',
    placeholder: 'mis. Tebet, Jakarta Selatan', required: false },
  { key: 'business_age', type: 'single', title: 'Sudah berapa lama usahamu berjalan?',
    options: BUSINESS_AGE_OPTIONS, required: true },
  { key: 'product_count', type: 'single', title: 'Berapa banyak jenis produkmu?',
    options: PRODUCT_COUNT_OPTIONS, required: true },
  { key: 'stock_method', type: 'single', title: 'Bagaimana kamu mengelola stok bahan?',
    options: STOCK_OPTIONS, required: true },
  { key: 'kendala', type: 'multi', title: 'Apa kendala terbesarmu saat ini?',
    hint: 'Boleh pilih lebih dari satu. Ini yang kami pakai untuk menyarankan fitur.',
    options: KENDALA_OPTIONS, required: true },
  { key: 'target', type: 'multi', title: 'Apa yang paling ingin kamu capai?',
    hint: 'Boleh pilih lebih dari satu.',
    options: TARGET_OPTIONS, required: true },
];
