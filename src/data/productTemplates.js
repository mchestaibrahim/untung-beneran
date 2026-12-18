// Template Smart Product Setup: usulan NAMA BAHAN berdasarkan jenis produk.
// HANYA nama -- tidak ada harga maupun takaran. Pengguna wajib mengisi/mengoreksi
// harga, takaran, dan harga jual sendiri (tidak ada angka yang dikarang sistem).
//
// Cara pakai: suggestIngredients(namaProduk, kategori) mencocokkan kata kunci di
// nama produk dulu (lebih spesifik), lalu jatuh ke template kategori, lalu ke
// default umum. Selalu mengembalikan daftar yang bisa diedit/dihapus pengguna.

// Kata kunci di NAMA produk -> daftar nama bahan. Dicek dengan includes().
const BY_KEYWORD = [
  { match: ['geprek', 'ayam goreng', 'ayam kremes'], names: ['Ayam', 'Nasi', 'Tepung', 'Cabai', 'Minyak goreng', 'Bumbu'] },
  { match: ['ayam bakar', 'bakar'], names: ['Ayam', 'Nasi', 'Kecap', 'Bumbu bakar', 'Arang'] },
  { match: ['bakso'], names: ['Daging sapi', 'Tepung tapioka', 'Mie', 'Kaldu', 'Bawang goreng'] },
  { match: ['mie ayam', 'mi ayam'], names: ['Mie', 'Ayam', 'Sawi', 'Kaldu', 'Bawang goreng', 'Kecap'] },
  { match: ['nasi goreng', 'nasgor'], names: ['Nasi', 'Telur', 'Bumbu nasi goreng', 'Kecap', 'Minyak goreng'] },
  { match: ['sate'], names: ['Daging', 'Bumbu kacang', 'Kecap', 'Tusuk sate', 'Lontong'] },
  { match: ['soto'], names: ['Ayam', 'Nasi', 'Kuah soto', 'Bihun', 'Bawang goreng'] },
  { match: ['gado', 'pecel'], names: ['Sayuran', 'Bumbu kacang', 'Tahu', 'Tempe', 'Kerupuk'] },
  { match: ['cilok', 'cimol', 'cilor'], names: ['Tepung tapioka', 'Tepung terigu', 'Bumbu', 'Saus', 'Minyak goreng'] },
  { match: ['martabak'], names: ['Tepung terigu', 'Telur', 'Gula', 'Mentega', 'Topping'] },
  { match: ['roti', 'bolu', 'kue'], names: ['Tepung terigu', 'Telur', 'Gula', 'Mentega', 'Ragi'] },
  { match: ['es teh', 'teh'], names: ['Teh', 'Gula', 'Es batu', 'Air', 'Gelas / cup'] },
  { match: ['es jeruk', 'jeruk'], names: ['Jeruk peras', 'Gula', 'Es batu', 'Air', 'Gelas / cup'] },
  { match: ['kopi', 'latte', 'espresso'], names: ['Kopi', 'Gula', 'Susu', 'Es batu', 'Gelas / cup'] },
  { match: ['jus'], names: ['Buah', 'Gula', 'Es batu', 'Air', 'Gelas / cup'] },
  { match: ['boba', 'milk tea', 'thai tea'], names: ['Teh', 'Susu', 'Boba / mutiara', 'Gula', 'Gelas / cup'] },
];

// Template per KATEGORI usaha (nilai value dari CATEGORY_OPTIONS di surveyQuestions.js).
const BY_CATEGORY = {
  makanan: ['Bahan utama', 'Nasi / pelengkap', 'Bumbu', 'Minyak goreng', 'Kemasan'],
  minuman: ['Bahan utama', 'Gula', 'Es batu', 'Air', 'Gelas / cup'],
  jajanan: ['Tepung', 'Bumbu / perisa', 'Minyak goreng', 'Kemasan'],
  katering: ['Bahan utama', 'Nasi / pelengkap', 'Sayur', 'Bumbu', 'Kemasan'],
  lainnya: ['Bahan utama', 'Bahan pelengkap', 'Kemasan'],
};

const DEFAULT_NAMES = ['Bahan utama', 'Bahan pelengkap', 'Kemasan'];

/**
 * Usulkan daftar nama bahan (string[]) untuk sebuah produk. Tidak pernah kosong.
 * @param {string} productName
 * @param {string} [category] value kategori dari survey
 */
export function suggestIngredientNames(productName = '', category = '') {
  const name = String(productName).toLowerCase().trim();
  if (name) {
    const hit = BY_KEYWORD.find((t) => t.match.some((kw) => name.includes(kw)));
    if (hit) return [...hit.names];
  }
  if (category && BY_CATEGORY[category]) return [...BY_CATEGORY[category]];
  return [...DEFAULT_NAMES];
}

/** Bentuk baris bahan draft (harga & takaran KOSONG, wajib diisi pengguna). */
export function draftIngredientsFor(productName, category) {
  return suggestIngredientNames(productName, category).map((n) => ({
    name: n, price: 0, quantity_per_serving: 1,
  }));
}
