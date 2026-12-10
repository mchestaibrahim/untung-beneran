// Utilitas tanggal berbasis zona waktu LOKAL pengguna (mis. WIB).
// Jangan pakai Date.toISOString() untuk tanggal kalender: itu UTC, sehingga
// di WIB tanggal bisa mundur satu hari (00.00-07.00) dan awal bulan jadi
// tanggal terakhir bulan sebelumnya.

/** Date -> "YYYY-MM-DD" menurut kalender lokal. */
export function toLocalISODate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** "YYYY-MM-DD" -> Date lokal (tanpa geser zona waktu). */
function fromISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-12-31" + 1 -> "2027-01-01". Geser n hari menurut kalender lokal. */
export function shiftDay(iso, n) {
  const d = fromISODate(iso);
  return toLocalISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

/**
 * Kisi kalender satu bulan untuk pemilih tanggal: minggu-minggu berisi 7 sel, Senin dulu
 * (kebiasaan kalender Indonesia). Sel di luar bulan itu = null.
 * @param {number} year
 * @param {number} month 0-11
 * @returns {Array<Array<string|null>>}
 */
export function calendarWeeks(year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7; // Senin = 0
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => toLocalISODate(new Date(year, month, i + 1)))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** "2026-12-05" -> "5 Des" (sumbu grafik, daftar singkat). */
export function formatShortDate(iso) {
  return fromISODate(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

/** "2026-12-05" -> "Desember 2026". */
export function formatMonthYear(iso) {
  return fromISODate(iso).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

/**
 * Tanggal pembanding "hari yang sama di bulan lalu", sebagai YYYY-MM-DD.
 * Dibatasi ke akhir bulan lalu: new Date(2026, 10, 31) TIDAK dibatasi oleh JavaScript, tapi
 * meluber ke 1 Des. Jadi 31 Des -> 30 Nov, 30 Mar 2026 -> 28 Feb, 31 Jan -> 31 Des tahun lalu.
 * `prevMonth` berformat "YYYY-MM".
 */
export function sameDayPrevMonthCutoff(todayISO, prevMonth) {
  const day = Number(todayISO.slice(8, 10));
  const [py, pm] = prevMonth.split('-').map(Number);
  const lastDay = new Date(py, pm, 0).getDate();
  return `${prevMonth}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
}

/**
 * Waktu relatif singkat untuk "Diperbarui …": "baru saja", "3 menit lalu", "2 jam lalu",
 * lalu jam saja ("pukul 08.15") setelah 6 jam. `ts` dan `now` dalam milidetik.
 */
export function timeAgo(ts, now = Date.now()) {
  const min = Math.floor(Math.max(0, now - ts) / 60_000);
  if (min < 1) return 'baru saja';
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 6) return `${hr} jam lalu`;
  return `pukul ${new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
}

/** Rentang bulan kalender yang memuat `date`, sebagai { start, end } (YYYY-MM-DD). */
export function currentPeriod(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth();
  return {
    start: toLocalISODate(new Date(y, m, 1)),
    end: toLocalISODate(new Date(y, m + 1, 0)),
  };
}
