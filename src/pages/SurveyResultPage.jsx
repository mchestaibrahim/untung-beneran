import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, Check, Target, Store } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { friendlyError } from '../services/errorMessage.js';
import { getSurvey } from '../services/surveyService.js';
import { listProducts } from '../services/productService.js';
import {
  CATEGORY_OPTIONS, BUSINESS_AGE_OPTIONS, KENDALA_OPTIONS,
} from '../data/surveyQuestions.js';

const labelOf = (options, value) => options.find((o) => o.value === value)?.label || value;

// Halaman hasil Smart Onboarding: ringkasan profil + kebutuhan teridentifikasi +
// rekomendasi fitur (dengan alasan & langkah awal) + tombol ke dashboard.
// Semua dari data survey yang tersimpan (bukan dummy).
export default function SurveyResultPage() {
  const { business } = useAuth();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState(null);
  const [noProducts, setNoProducts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!business?.id) return undefined;
    let active = true;
    (async () => {
      try {
        const [row, products] = await Promise.all([
          getSurvey(business.id),
          listProducts(business.id).catch(() => []),
        ]);
        if (!active) return;
        // Belum pernah isi survey: tidak ada hasil untuk ditampilkan.
        if (!row?.completed_at) { navigate('/survey', { replace: true }); return; }
        setSurvey(row);
        // Belum punya produk -> arahkan ke Smart Product Setup lewat tombol utama.
        setNoProducts(products.length === 0);
      } catch (e) {
        if (active) setError(friendlyError(e, 'Hasil survey belum bisa dimuat.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [business?.id, navigate]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-canvas"><Spinner /></div>;
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="ub-card max-w-md p-6 text-center">
          <p className="text-sm text-muted">{error}</p>
          <Link to="/dashboard" className="ub-btn-primary mt-4 inline-flex min-h-[44px]">Ke Dashboard</Link>
        </div>
      </div>
    );
  }

  const a = survey.answers || {};
  const recs = Array.isArray(survey.recommendations) ? survey.recommendations : [];
  const kendalaLabels = (Array.isArray(a.kendala) ? a.kendala : []).map((v) => labelOf(KENDALA_OPTIONS, v));

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6"><BrandLogo size={30} withText /></div>

        <div className="ub-card ub-rise p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles size={14} aria-hidden="true" /> Smart Onboarding
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em]">
            Siap, {a.business_name || business?.business_name || 'usahamu'}!
          </h1>
          <p className="mt-1 text-sm text-muted">
            Berdasarkan jawabanmu, inilah fitur yang paling kami sarankan untuk kamu mulai.
          </p>

          {/* Ringkasan profil */}
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <Fact icon={Store} label="Kategori" value={a.category ? labelOf(CATEGORY_OPTIONS, a.category) : '—'} />
            <Fact icon={Target} label="Usia usaha" value={a.business_age ? labelOf(BUSINESS_AGE_OPTIONS, a.business_age) : '—'} />
            {a.location && <Fact icon={Store} label="Lokasi" value={a.location} />}
          </dl>

          {kendalaLabels.length > 0 && (
            <div className="mt-5">
              <p className="ub-label">Kebutuhan yang kami kenali</p>
              <ul className="mt-1.5 flex flex-wrap gap-2">
                {kendalaLabels.map((k) => (
                  <li key={k} className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-ink">{k}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Rekomendasi fitur */}
        <p className="ios-section-title mt-6">Fitur prioritas untukmu</p>
        <div className="space-y-3">
          {recs.map((r, i) => (
            <Link key={r.key} to={r.to}
              className="ub-card ub-rise group flex items-start gap-4 p-5 transition-all active:scale-[0.99]"
              style={{ animationDelay: `${i * 60}ms` }}>
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[17px] font-semibold">{r.title}</h3>
                <p className="mt-0.5 text-sm text-muted">{r.desc}</p>
                <p className="mt-2 text-sm"><span className="font-semibold text-ink">Kenapa: </span><span className="text-muted">{r.reason}</span></p>
                <p className="mt-1 flex items-start gap-1.5 text-sm">
                  <Check size={16} className="mt-0.5 shrink-0 text-profit" aria-hidden="true" />
                  <span><span className="font-semibold text-ink">Langkah awal: </span><span className="text-muted">{r.firstStep}</span></span>
                </p>
              </div>
              <ArrowRight size={18} className="mt-1 shrink-0 text-tertiary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {noProducts ? (
            <Link to="/produk/setup?from=survey" className="ub-btn-primary min-h-[48px] flex-1 justify-center">
              Siapkan produk saya <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : (
            <Link to="/penjualan?rekap=1" className="ub-btn-secondary min-h-[48px] flex-1 justify-center">
              Catat penjualan hari ini
            </Link>
          )}
          <button type="button" onClick={() => navigate('/dashboard', { replace: true })}
            className={`min-h-[48px] flex-1 justify-center ${noProducts ? 'ub-btn-secondary' : 'ub-btn-primary'}`}>
            {noProducts ? 'Nanti saja' : <>Masuk ke Dashboard <ArrowRight size={18} aria-hidden="true" /></>}
          </button>
        </div>
      </div>
    </div>
  );
}

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl bg-canvas p-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        <Icon size={13} aria-hidden="true" /> {label}
      </dt>
      <dd className="mt-0.5 truncate font-semibold text-ink" title={value}>{value}</dd>
    </div>
  );
}
