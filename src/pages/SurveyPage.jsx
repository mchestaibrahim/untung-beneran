import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../components/common/Toast.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';
import { friendlyError } from '../services/errorMessage.js';
import { QUESTIONS } from '../data/surveyQuestions.js';
import { getSurvey, saveSurvey } from '../services/surveyService.js';

// Smart Onboarding: survey multi-langkah untuk mengenali kebutuhan pemilik usaha.
// Satu pertanyaan per langkah dengan progress bar (pola sama dengan OnboardingPage),
// animasi transisi ub-rise, dan pilihan interaktif. Jawaban dianalisis di server
// lalu pengguna diarahkan ke halaman hasil.
//
// ?edit=1 (dari Pengaturan): memuat jawaban sebelumnya untuk diperbarui.
export default function SurveyPage() {
  const { business, refreshSurvey } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isEdit = params.get('edit') === '1';

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ business_name: business?.business_name || '' });
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(!isEdit);

  const total = QUESTIONS.length;
  const q = QUESTIONS[step];

  // Mode edit: isi jawaban dari survey yang sudah ada.
  useEffect(() => {
    if (!isEdit || !business?.id) return;
    let active = true;
    (async () => {
      try {
        const row = await getSurvey(business.id);
        if (active && row?.answers) setAnswers((a) => ({ ...a, ...row.answers }));
      } catch { /* abaikan: mulai dari jawaban default */ } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => { active = false; };
  }, [isEdit, business?.id]);

  const value = answers[q.key];
  const answered = useMemo(() => {
    if (!q.required) return true;
    if (q.type === 'multi') return Array.isArray(value) && value.length > 0;
    if (q.type === 'text') return String(value || '').trim() !== '';
    return value != null && value !== '';
  }, [q, value]);

  const setValue = (v) => setAnswers((a) => ({ ...a, [q.key]: v }));
  const toggleMulti = (v) => setAnswers((a) => {
    const cur = Array.isArray(a[q.key]) ? a[q.key] : [];
    return { ...a, [q.key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
  });

  const next = () => { if (answered && step < total - 1) setStep(step + 1); };
  const back = () => { if (step > 0) setStep(step - 1); };

  const finish = async () => {
    if (!answered) return;
    setBusy(true);
    try {
      await saveSurvey(business.id, answers);
      await refreshSurvey(business);
      navigate('/survey/hasil', { replace: true });
    } catch (e) {
      toast.error(friendlyError(e, 'Jawaban belum tersimpan. Coba lagi.'));
    } finally { setBusy(false); }
  };

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="ub-skel-dark h-24 w-full max-w-lg rounded-card" aria-label="Memuat survey…" role="status" />
      </div>
    );
  }

  const isLast = step === total - 1;

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6">
          <BrandLogo size={30} withText />
          <div className="mt-5 flex items-center gap-3">
            <ol className="flex flex-1 gap-1.5" aria-hidden="true">
              {QUESTIONS.map((_, n) => (
                <li key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${step >= n ? 'bg-accent' : 'bg-line'}`} />
              ))}
            </ol>
            <p className="shrink-0 text-sm font-semibold text-muted" aria-live="polite">Langkah {step + 1} dari {total}</p>
          </div>
          {!isEdit && (
            <p className="mt-3 text-sm text-muted">
              Beberapa pertanyaan singkat supaya kami bisa menyarankan fitur yang paling kamu butuhkan.
            </p>
          )}
        </div>

        <div className="ub-card p-6 sm:p-8">
          <div key={step} className="ub-rise">
            <h1 className="text-2xl font-extrabold tracking-[-0.02em]">
              {q.type === 'text' ? <label htmlFor={`q-${q.key}`}>{q.title}</label> : q.title}
            </h1>
            {q.hint && <p className="mt-1 text-sm text-muted">{q.hint}</p>}

            <div className="mt-5">
              {q.type === 'text' && (
                <input id={`q-${q.key}`} autoFocus className="ub-input" value={value || ''}
                  placeholder={q.placeholder}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && answered && !isLast) { e.preventDefault(); next(); } }} />
              )}

              {q.type === 'single' && (
                <div className="grid gap-2.5" role="radiogroup" aria-label={q.title}>
                  {q.options.map((o) => {
                    const active = value === o.value;
                    return (
                      <button key={o.value} type="button" role="radio" aria-checked={active}
                        onClick={() => setValue(o.value)}
                        className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-left text-sm font-semibold transition-all active:scale-[0.98] ${
                          active ? 'border-accent bg-accent text-white shadow-pop' : 'border-line bg-surface text-ink hover:bg-panel'
                        }`}>
                        <span className="flex-1">{o.label}</span>
                        {active && <Check size={16} className="shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === 'multi' && (
                <div className="grid gap-2.5" role="group" aria-label={q.title}>
                  {q.options.map((o) => {
                    const active = Array.isArray(value) && value.includes(o.value);
                    return (
                      <button key={o.value} type="button" aria-pressed={active}
                        onClick={() => toggleMulti(o.value)}
                        className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-left text-sm font-semibold transition-all active:scale-[0.98] ${
                          active ? 'border-accent bg-accent text-white shadow-pop' : 'border-line bg-surface text-ink hover:bg-panel'
                        }`}>
                        <span className="flex-1">{o.label}</span>
                        {active && <Check size={16} className="shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-between">
              <button type="button" onClick={back} disabled={step === 0} className="ub-btn-ghost min-h-[44px] disabled:opacity-0">
                <ArrowLeft size={18} aria-hidden="true" /> Kembali
              </button>
              {isLast ? (
                <button type="button" onClick={finish} disabled={!answered || busy} className="ub-btn-primary min-h-[44px]">
                  {busy ? 'Menyimpan…' : 'Lihat hasil'} <Check size={18} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={next} disabled={!answered} className="ub-btn-primary min-h-[44px]">
                  Lanjut <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
