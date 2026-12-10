import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

// H10: tur singkat 3 langkah di Ringkasan, sekali per usaha, bisa dilewati, bisa diulang dari Bantuan.
// Bukan overlay penutup layar: kartu kecil di tepi atas/bawah (mana yang tidak menutupi target), dan bagian yang dijelaskan digulir ke tengah
// lalu diberi bingkai (kelas ub-tour-target). Target dicari lewat atribut data-tour; langkah yang
// targetnya tidak ada (mis. belum ada penjualan) dilewati.

const STEPS = [
  { target: 'profit', title: 'Untung bersih', body: 'Uang yang benar-benar jadi milikmu bulan ini: omzet dikurangi modal bahan, komisi aplikasi, kemasan, dan promo.' },
  { target: 'salary', title: 'Gaji Aman', body: 'Berapa yang masih boleh kamu ambil untuk diri sendiri tanpa mengganggu modal usaha. Dihitung dari untung, bukan omzet.' },
  { target: 'record', title: 'Catat Penjualan', body: 'Setiap penjualan yang kamu catat langsung menambah untung dan Gaji Aman. Di keyboard, tekan N.' },
];

const doneKey = (businessId) => `ub:tour-done:${businessId}`;
export const isTourDone = (businessId) => { try { return localStorage.getItem(doneKey(businessId)) === '1'; } catch { return true; } };
const markDone = (businessId) => { try { localStorage.setItem(doneKey(businessId), '1'); } catch { /* mode privat */ } };
export const resetTour = (businessId) => { try { localStorage.removeItem(doneKey(businessId)); } catch { /* mode privat */ } };

// Elemen target yang sedang terlihat (tombol Catat ada versi desktop dan versi menempel di HP).
const findTarget = (name) => [...document.querySelectorAll(`[data-tour="${name}"]`)].find((el) => el.getClientRects().length > 0);

export default function DashboardTour({ businessId, onDone }) {
  // Target dicari sesudah halaman terpasang (saat render pertama elemennya belum ada di DOM).
  const [steps, setSteps] = useState([]);
  useEffect(() => { setSteps(STEPS.filter((s) => findTarget(s.target))); }, []);
  const [i, setI] = useState(0);
  const titleRef = useRef(null);
  const step = steps[i];

  const finish = () => { markDone(businessId); onDone?.(); };

  // L14: kartu menempel di tepi layar (atas atau bawah) yang paling sedikit menutupi target.
  // Mis. tombol Catat yang menempel di bawah HP -> kartu pindah ke atas.
  const cardRef = useRef(null);
  const [edge, setEdge] = useState('bottom');
  useEffect(() => {
    if (!step) return undefined;
    const el = findTarget(step.target);
    if (!el) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView?.({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    el.classList.add('ub-tour-target');
    titleRef.current?.focus();
    const place = () => {
      const r = el.getBoundingClientRect();
      const h = (cardRef.current?.offsetHeight || 180) + 12;
      const vh = window.innerHeight;
      const bottomGap = window.innerWidth < 640 ? 96 : 24; // di HP, di atas tombol yang menempel
      const coverTop = Math.max(0, Math.min(r.bottom, 12 + h) - Math.max(r.top, 12));
      const coverBottom = Math.max(0, Math.min(r.bottom, vh - bottomGap) - Math.max(r.top, vh - bottomGap - h));
      setEdge(coverBottom > coverTop ? 'top' : 'bottom');
    };
    // F15: ukur BEBERAPA kali, bukan sekali. Saat baru login (360×800), redirect + gulir halus bisa
    // masih berjalan ketika timer tunggal berbunyi, sehingga kartu sempat menutupi targetnya sendiri.
    // scrollend belum ada di semua browser; cadangannya rangkaian timer sampai layout tenang.
    const rid = requestAnimationFrame(place);
    const timers = (reduce ? [0] : [120, 300, 450, 750]).map((ms) => setTimeout(place, ms));
    window.addEventListener('scrollend', place);
    window.addEventListener('resize', place);
    return () => {
      cancelAnimationFrame(rid);
      timers.forEach(clearTimeout);
      window.removeEventListener('scrollend', place);
      window.removeEventListener('resize', place);
      el.classList.remove('ub-tour-target');
    };
  }, [step]);

  // F9: Esc menutup + focus-trap ringan. Tab tidak boleh bocor ke halaman hidup di belakang kartu;
  // ia berputar di antara tombol tur saja. (Tur bukan modal penuh, jadi trap-nya ringan, bukan inert.)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { finish(); return; }
      if (e.key !== 'Tab') return;
      const card = cardRef.current;
      if (!card) return;
      const items = [...card.querySelectorAll('button:not(:disabled)')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!card.contains(active)) { e.preventDefault(); first.focus(); return; }
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!step) return null;
  const last = i === steps.length - 1;

  return (
    <div ref={cardRef} role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-body"
      className={`ub-pop fixed inset-x-3 z-40 mx-auto max-w-sm rounded-2xl bg-ink p-4 text-white shadow-card-lg ${
        edge === 'top' ? 'top-3' : 'bottom-24 sm:bottom-6'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-white/80">Langkah {i + 1} dari {steps.length}</p>
          <h2 id="tour-title" ref={titleRef} tabIndex={-1} className="mt-0.5 text-base font-bold focus:outline-none">{step.title}</h2>
        </div>
        <button type="button" onClick={finish} aria-label="Tutup tur"
          className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <p id="tour-body" className="mt-1.5 text-sm text-white/95">{step.body}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button type="button" onClick={finish} className="min-h-[44px] rounded-xl px-3 text-sm font-medium text-white/90 hover:bg-white/10">
          Lewati
        </button>
        <div className="flex gap-2">
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} className="min-h-[44px] rounded-xl px-3 text-sm font-medium text-white hover:bg-white/10">
              Kembali
            </button>
          )}
          <button type="button" onClick={() => (last ? finish() : setI(i + 1))}
            className="min-h-[44px] rounded-xl bg-white px-4 text-sm font-semibold text-ink hover:bg-white/90">
            {last ? 'Selesai' : 'Lanjut'}
          </button>
        </div>
      </div>
    </div>
  );
}
