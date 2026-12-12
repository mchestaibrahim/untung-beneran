// H3: hapus yang bisa diurungkan, tanpa soft-delete di database. Baris langsung hilang dari
// layar, tapi panggilan hapus ke server baru dikirim setelah UNDO_MS. "Urungkan" membatalkan
// timer, jadi data tidak pernah benar-benar terhapus.
//
// Timer disimpan di tingkat modul (bukan di komponen), jadi pindah halaman di dalam aplikasi
// tidak membatalkan hapus. Kalau tab ditutup sebelum waktunya (pagehide), hapus dikirim saat itu
// juga lewat `onUnload` (fetch keepalive, lihat keepaliveDelete.js), karena fetch biasa dibatalkan
// browser saat halaman dibongkar. Kalau tetap gagal terkirim, barisnya tetap ada: arah gagalnya aman.

export const UNDO_MS = 10000;
const pending = new Map(); // key -> { timer, run, onUnload }

/**
 * @param {string} key id baris (mis. id penjualan)
 * @param {() => Promise<void>} commit panggilan hapus sungguhan
 * @param {{ ms?: number, onError?: (e: unknown) => void, onDone?: () => void, onUnload?: () => void }} opts
 *   onUnload: kirim hapus secara sinkron saat tab ditutup (mis. keepaliveDelete); tanpa ini dipakai commit.
 * @returns {() => boolean} undo: true bila berhasil dibatalkan (belum terkirim)
 */
export function scheduleDelete(key, commit, { ms = UNDO_MS, onError, onDone, onUnload } = {}) {
  cancelDelete(key);
  const run = async () => {
    pending.delete(key);
    try { await commit(); onDone?.(); } catch (e) { onError?.(e); }
  };
  pending.set(key, { timer: setTimeout(run, ms), run, onUnload });
  return () => cancelDelete(key);
}

/**
 * L6: beberapa hapus beruntun digabung dalam satu toast "n ... akan terhapus · Urungkan". Supaya
 * Urungkan di toast gabungan tetap berlaku untuk semuanya, tenggat hapus yang lebih awal
 * disamakan dengan yang terbaru. false bila sudah terkirim (tidak ada yang diperpanjang).
 */
export function extendDelete(key, ms = UNDO_MS) {
  const p = pending.get(key);
  if (!p) return false;
  clearTimeout(p.timer);
  p.timer = setTimeout(p.run, ms);
  return true;
}

/** Tahan hapus yang tertunda (mis. toast sedang disorot); lanjutkan dengan extendDelete. */
export function pauseDelete(key) {
  const p = pending.get(key);
  if (p) clearTimeout(p.timer);
}

/** Tab ditutup: kirim semua yang tertunda dengan cara yang bertahan saat halaman dibongkar. */
export function flushDeletesOnUnload() {
  for (const [key, p] of [...pending]) {
    clearTimeout(p.timer);
    if (p.onUnload) { pending.delete(key); p.onUnload(); } else p.run();
  }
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

if (typeof window !== 'undefined') window.addEventListener('pagehide', flushDeletesOnUnload);
