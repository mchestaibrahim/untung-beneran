import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ChevronRight } from 'lucide-react';
import { getSurvey } from '../../services/surveyService.js';

// Personalisasi dashboard dari hasil Smart Onboarding: shortcut fitur prioritas
// sesuai jawaban survey. ADITIF -- bila survey belum ada / gagal dimuat, panel
// tidak dirender sama sekali, jadi dashboard yang lama tidak terganggu.
export default function PriorityPanel({ businessId }) {
  const [recs, setRecs] = useState(null);

  useEffect(() => {
    if (!businessId) return undefined;
    let active = true;
    (async () => {
      try {
        const row = await getSurvey(businessId);
        if (active && Array.isArray(row?.recommendations) && row.recommendations.length) {
          setRecs(row.recommendations.slice(0, 3));
        }
      } catch { /* diam: panel opsional, jangan ganggu dashboard */ }
    })();
    return () => { active = false; };
  }, [businessId]);

  if (!recs) return null;

  return (
    <section aria-labelledby="priority-title">
      <div className="mb-2 flex items-center gap-1.5">
        <Sparkles size={15} className="text-accent" aria-hidden="true" />
        <p id="priority-title" className="ios-section-title !mb-0">Prioritas untukmu</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {recs.map((r) => (
          <Link key={r.key} to={r.to}
            className="ub-card group flex min-h-[44px] flex-col gap-1 p-4 transition-all active:scale-[0.99]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold">{r.title}</h3>
              <ChevronRight size={16} className="shrink-0 text-tertiary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="text-[13px] text-muted">{r.desc}</p>
          </Link>
        ))}
      </div>
      <Link to="/survey/hasil"
        className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand hover:underline">
        Lihat semua rekomendasi <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </section>
  );
}
