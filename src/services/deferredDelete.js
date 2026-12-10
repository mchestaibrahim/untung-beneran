// H3: hapus yang bisa diurungkan, tanpa soft-delete di database. Baris langsung hilang dari
// layar, tapi panggilan hapus ke server baru dikirim setelah UNDO_MS. "Urungkan" membatalkan
// timer, jadi data tidak pernah benar-benar terhapus.
//
// Timer disimpan di tingkat modul (bukan di komponen), jadi pindah halaman di dalam aplikasi
// tidak membatalkan hapus. Kalau tab ditutup sebelum waktunya, hapus dicoba dikirim saat itu
// juga (pagehide); kalau gagal terkirim, barisnya tetap ada. Arah gagalnya aman: data tidak hilang.

export const UNDO_MS = 6000;
const pending = new Map(); // key -> { timer, commit }

/**
 * @param {string} key id baris (mis. id penjualan)
 * @param {() => Promise<void>} commit panggilan hapus sungguhan
 * @param {{ ms?: number, onError?: (e: unknown) => void, onDone?: () => void }} opts
 * @returns {() => boolean} undo: true bila berhasil dibatalkan (belum terkirim)
 */
export function scheduleDelete(key, commit, { ms = UNDO_MS, onError, onDone } = {}) {
  cancelDelete(key);
  const run = async () => {
    pending.delete(key);
    try { await commit(); onDone?.(); } catch (e) { onError?.(e); }
  };
  pending.set(key, { timer: setTimeout(run, ms), run });
  return () => cancelDelete(key);
}

export function cancelDelete(key) {
  const p = pending.get(key);
  if (!p) return false;
  clearTimeout(p.timer);
  pending.delete(key);
  return true;
}

/** Baris yang sedang menunggu dihapus: disembunyikan dari daftar yang dimuat ulang. */
export const isPendingDelete = (key) => pending.has(key);

/** Kirim semua hapus yang tertunda sekarang juga (dipakai saat tab ditutup, dan di tes). */
export function flushDeletes() {
  return Promise.all([...pending.values()].map((p) => { clearTimeout(p.timer); return p.run(); }));
}

if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { flushDeletes(); });
