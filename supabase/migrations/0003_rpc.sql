-- =====================================================================
-- Untung Beneran -- RPC untuk operasi finansial sensitif
-- Dijalankan di server (bukan dipercayakan ke frontend).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Hitung ringkasan dompet usaha untuk satu periode (bulan).
-- Untung bersih dihitung dari SNAPSHOT tiap transaksi, bukan dari omzet kotor.
-- ---------------------------------------------------------------------
create or replace function public.wallet_summary(
  p_business_id uuid,
  p_period_start date,
  p_period_end   date
)
returns table (
  net_profit        bigint,
  reserve_fund      bigint,
  salary_allocation bigint,
  remaining_funds   bigint,
  total_withdrawals bigint,
  safe_salary       bigint
)
language plpgsql security definer stable
set search_path = public as $$
declare
  v_reserve_pct numeric;
  v_salary_pct  numeric;
  v_net         bigint;
  v_withdrawn   bigint;
begin
  if not public.owns_business(p_business_id) then
    raise exception 'Akses ditolak';
  end if;

  select reserve_percentage, salary_percentage
    into v_reserve_pct, v_salary_pct
  from public.businesses where id = p_business_id;

  -- untung bersih per transaksi (pakai snapshot), dijumlah
  select coalesce(sum(
    s.quantity * (
      s.selling_price_snapshot
      - s.hpp_snapshot
      - round(s.commission_snapshot * s.selling_price_snapshot)
      - s.packaging_cost_snapshot
      - s.seller_promotion_snapshot
    )
  ), 0)::bigint
  into v_net
  from public.sales s
  where s.business_id = p_business_id
    and s.transaction_date between p_period_start and p_period_end;

  if v_net < 0 then v_net := 0; end if; -- alokasi tak pernah dari angka negatif

  select coalesce(sum(amount), 0)::bigint into v_withdrawn
  from public.salary_withdrawals
  where business_id = p_business_id
    and withdrawal_date between p_period_start and p_period_end;

  net_profit        := v_net;
  reserve_fund      := round(v_net * v_reserve_pct);
  salary_allocation := round(v_net * v_salary_pct);
  remaining_funds   := greatest(0, v_net - reserve_fund - salary_allocation);
  total_withdrawals := v_withdrawn;
  safe_salary       := greatest(0, salary_allocation - v_withdrawn);
  return next;
end;
$$;

-- ---------------------------------------------------------------------
-- Penarikan gaji atomik. Tolak bila melebihi gaji aman periode berjalan.
-- ---------------------------------------------------------------------
create or replace function public.withdraw_salary(
  p_business_id uuid,
  p_amount      bigint,
  p_date        date default current_date,
  p_notes       text default null
)
returns public.salary_withdrawals
language plpgsql security definer volatile
set search_path = public as $$
declare
  v_period_start date;
  v_period_end   date;
  v_safe         bigint;
  v_row          public.salary_withdrawals;
begin
  if not public.owns_business(p_business_id) then
    raise exception 'Akses ditolak';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Jumlah penarikan harus lebih dari 0';
  end if;

  -- Kunci baris usaha: dua penarikan bersamaan diproses bergiliran,
  -- jadi tidak bisa sama-sama lolos cek gaji aman.
  perform 1 from public.businesses where id = p_business_id for update;

  v_period_start := date_trunc('month', p_date)::date;
  v_period_end   := (date_trunc('month', p_date) + interval '1 month - 1 day')::date;

  select safe_salary into v_safe
  from public.wallet_summary(p_business_id, v_period_start, v_period_end);

  if p_amount > v_safe then
    raise exception 'Penarikan (%) melebihi gaji aman (%) untuk periode ini', p_amount, v_safe;
  end if;

  insert into public.salary_withdrawals (business_id, amount, withdrawal_date, notes)
  values (p_business_id, p_amount, p_date, p_notes)
  returning * into v_row;

  return v_row;
end;
$$;
