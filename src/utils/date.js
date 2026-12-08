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

/** Rentang bulan kalender yang memuat `date`, sebagai { start, end } (YYYY-MM-DD). */
export function currentPeriod(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth();
  return {
    start: toLocalISODate(new Date(y, m, 1)),
    end: toLocalISODate(new Date(y, m + 1, 0)),
  };
}
