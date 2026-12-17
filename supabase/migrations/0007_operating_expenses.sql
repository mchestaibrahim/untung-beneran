-- =====================================================================
-- Untung Beneran -- Biaya operasional (sewa, gas, listrik, upah, dll).
-- Sebelum ini, untung bersih = margin tiap transaksi penjualan saja;
-- biaya operasional tidak ikut, jadi "untung beneran" dan "Gaji Aman"
-- tampil lebih besar dari aslinya. Migrasi ini mencatat biaya itu per
-- bulan dan menguranginya dari untung bersih di wallet_summary.
--
-- Pola "tiap bulan" (is_recurring) = penanda agar baris mudah DISALIN ke
-- bulan berikutnya (lihat copy_recurring_expenses), bukan template yang
-- otomatis muncul di tiap periode. Jadi tiap bulan tetap punya baris
-- sendiri, konsisten dengan sales & salary_withdrawals yang per periode.
-- Nilai uang BIGINT (rupiah). Tanggal date (kalender lokal).
-- =====================================================================

-- ---------------------------------------------------------------------
-- operating_expenses
-- ---------------------------------------------------------------------
create table if not exists public.operating_expenses (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses (id) on delete cascade,
  amount       bigint not null check (amount > 0),
  category     text not null check (category in ('sewa','gas','listrik','upah','lainnya')),
  expense_date date not null default current_date,
  is_recurring boolean not null default false,
  notes        text,
  created_at   timestamptz not null default now()
);
create index if not exists idx_expenses_business on public.operating_expenses (business_id);
create index if not exists idx_expenses_date     on public.operating_expenses (business_id, expense_date);

-- ---- RLS: hanya pemilik usaha (setara policy sales_all) -------------
alter table public.operating_expenses enable row level security;

drop policy if exists expenses_all on public.operating_expenses;
create policy expenses_all on public.operating_expenses
  for all using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

-- ---------------------------------------------------------------------
-- wallet_summary: kurangi total biaya operasional periode dari untung
-- bersih SEBELUM alokasi cadangan/gaji dihitung. Tambahan kolom
-- operating_expenses supaya frontend bisa menampilkannya terpisah.
-- gross_profit = margin penjualan (angka lama); net_profit = setelah biaya.
--
-- Kolom OUT bertambah, jadi CREATE OR REPLACE saja tidak cukup (Postgres
-- menolak mengubah tipe kembalian). DROP dulu. withdraw_salary memanggil
-- fungsi ini saat dijalankan, bukan dependensi tersimpan, jadi DROP aman
-- tanpa CASCADE; withdraw_salary tetap utuh dan memakai versi baru.
-- ---------------------------------------------------------------------
drop function if exists public.wallet_summary(uuid, date, date);

create or replace function public.wallet_summary(
  p_business_id uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  net_profit         bigint,
  reserve_fund       bigint,
  salary_allocation  bigint,
  remaining_funds    bigint,
  total_withdrawals  bigint,
  safe_salary        bigint,
  gross_profit       bigint,
  operating_expenses bigint
)
language plpgsql security definer stable
set search_path = public as $$
declare
  v_reserve_pct numeric;
  v_salary_pct  numeric;
  v_gross       bigint;
  v_expenses    bigint;
  v_net         bigint;
  v_withdrawn   bigint;
begin
  if not public.owns_business(p_business_id) then
    raise exception 'Akses ditolak';
  end if;

  select reserve_percentage, salary_percentage
    into v_reserve_pct, v_salary_pct
  from public.businesses where id = p_business_id;

  -- margin penjualan per transaksi (pakai snapshot), dijumlah
  select coalesce(sum(
    s.quantity * (
      s.selling_price_snapshot
      - s.hpp_snapshot
      - round(s.commission_snapshot * s.selling_price_snapshot)
      - s.packaging_cost_snapshot
      - s.seller_promotion_snapshot
    )
  ), 0)::bigint
  into v_gross
  from public.sales s
  where s.business_id = p_business_id
    and s.transaction_date between p_period_start and p_period_end;

  -- total biaya operasional periode ini
  select coalesce(sum(amount), 0)::bigint
  into v_expenses
  from public.operating_expenses
  where business_id = p_business_id
    and expense_date between p_period_start and p_period_end;

  v_net := v_gross - v_expenses;
  if v_net < 0 then v_net := 0; end if; -- alokasi tak pernah dari angka negatif

  select coalesce(sum(amount), 0)::bigint into v_withdrawn
  from public.salary_withdrawals
  where business_id = p_business_id
    and withdrawal_date between p_period_start and p_period_end;

  net_profit         := v_net;
  reserve_fund       := round(v_net * v_reserve_pct);
  salary_allocation  := round(v_net * v_salary_pct);
  remaining_funds    := greatest(0, v_net - reserve_fund - salary_allocation);
  total_withdrawals  := v_withdrawn;
  safe_salary        := greatest(0, salary_allocation - v_withdrawn);
  gross_profit       := v_gross;
  operating_expenses := v_expenses;
  return next;
end;
$$;

-- Tanda tangan fungsi tidak berubah, tapi definisi baru perlu hak EXECUTE
-- yang sama (CREATE OR REPLACE mempertahankannya; ditegaskan ulang di sini).
revoke execute on function public.wallet_summary(uuid, date, date) from public, anon;
grant execute on function public.wallet_summary(uuid, date, date) to authenticated;

-- ---------------------------------------------------------------------
-- copy_recurring_expenses: salin biaya "tiap bulan" dari bulan sumber ke
-- bulan tujuan. Idempenten per kategori+jumlah: baris berulang yang sudah
-- ada di bulan tujuan (kategori & jumlah sama) tidak diduplikasi, jadi
-- aman ditekan dua kali. Tanggal disesuaikan ke hari yang sama di bulan
-- tujuan (dibatasi akhir bulan). Mengembalikan baris yang baru dibuat.
-- ---------------------------------------------------------------------
create or replace function public.copy_recurring_expenses(
  p_business_id uuid,
  p_from_month  date,  -- tanggal mana pun di bulan sumber
  p_to_month    date   -- tanggal mana pun di bulan tujuan
)
returns setof public.operating_expenses
language plpgsql security definer volatile
set search_path = public as $$
declare
  v_from_start date;
  v_from_end   date;
  v_to_start   date;
  v_to_last    int;   -- hari terakhir bulan tujuan
begin
  if not public.owns_business(p_business_id) then
    raise exception 'Akses ditolak';
  end if;

  v_from_start := date_trunc('month', p_from_month)::date;
  v_from_end   := (date_trunc('month', p_from_month) + interval '1 month - 1 day')::date;
  v_to_start   := date_trunc('month', p_to_month)::date;
  v_to_last    := extract(day from (date_trunc('month', p_to_month) + interval '1 month - 1 day'))::int;

  return query
  insert into public.operating_expenses (business_id, amount, category, expense_date, is_recurring, notes)
  select
    p_business_id,
    src.amount,
    src.category,
    -- hari yang sama, dibatasi ke akhir bulan tujuan
    (v_to_start + (least(extract(day from src.expense_date)::int, v_to_last) - 1))::date,
    true,
    src.notes
  from public.operating_expenses src
  where src.business_id = p_business_id
    and src.is_recurring
    and src.expense_date between v_from_start and v_from_end
    -- jangan duplikasi: kategori+jumlah yang sama belum ada di bulan tujuan
    and not exists (
      select 1 from public.operating_expenses dst
      where dst.business_id = p_business_id
        and dst.expense_date between v_to_start and (v_to_start + (v_to_last - 1))::date
        and dst.category = src.category
        and dst.amount = src.amount
    )
  returning *;
end;
$$;

revoke execute on function public.copy_recurring_expenses(uuid, date, date) from public, anon;
grant execute on function public.copy_recurring_expenses(uuid, date, date) to authenticated;
