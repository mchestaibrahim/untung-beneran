-- =====================================================================
-- Untung Beneran -- Smart Onboarding: survey kebutuhan pemilik usaha.
-- Satu survey per usaha (1:1 lewat business_id unik). Jawaban & hasil
-- analisis (rekomendasi fitur) disimpan sebagai jsonb supaya fleksibel
-- tanpa mengubah skema inti. Survey hanya untuk pemilik usaha -- aplikasi
-- ini tidak punya konsep "pembeli".
--
-- completed_at menandai survey sudah selesai: dipakai routing untuk
-- memutuskan apakah pengguna masih perlu diarahkan ke halaman survey.
-- =====================================================================

create table if not exists public.onboarding_surveys (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses (id) on delete cascade,
  answers         jsonb not null default '{}'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  completed_at    timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint onboarding_surveys_one_per_business unique (business_id)
);
create index if not exists idx_surveys_business on public.onboarding_surveys (business_id);

-- ---- RLS: hanya pemilik usaha (setara policy sales_all / expenses_all) ----
alter table public.onboarding_surveys enable row level security;

drop policy if exists surveys_all on public.onboarding_surveys;
create policy surveys_all on public.onboarding_surveys
  for all using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

-- updated_at ikut trigger yang sama dengan tabel lain.
drop trigger if exists trg_touch_onboarding_surveys on public.onboarding_surveys;
create trigger trg_touch_onboarding_surveys before update on public.onboarding_surveys
  for each row execute function public.touch_updated_at();
