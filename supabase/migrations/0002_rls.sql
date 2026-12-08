-- =====================================================================
-- Untung Beneran -- Row Level Security
-- Tiap user hanya bisa baca/tulis data usahanya sendiri.
-- Kepemilikan divalidasi lewat auth.uid() = businesses.user_id.
-- =====================================================================

alter table public.businesses            enable row level security;
alter table public.products              enable row level security;
alter table public.ingredients           enable row level security;
alter table public.sales_channels        enable row level security;
alter table public.product_channel_prices enable row level security;
alter table public.sales                 enable row level security;
alter table public.salary_withdrawals    enable row level security;

-- Helper: apakah business_id milik user yang sedang login?
create or replace function public.owns_business(bid uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.businesses b
    where b.id = bid and b.user_id = auth.uid()
  );
$$;

-- ---- businesses -----------------------------------------------------
drop policy if exists businesses_select on public.businesses;
create policy businesses_select on public.businesses
  for select using (user_id = auth.uid());
drop policy if exists businesses_insert on public.businesses;
create policy businesses_insert on public.businesses
  for insert with check (user_id = auth.uid());
drop policy if exists businesses_update on public.businesses;
create policy businesses_update on public.businesses
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists businesses_delete on public.businesses;
create policy businesses_delete on public.businesses
  for delete using (user_id = auth.uid());

-- ---- products -------------------------------------------------------
drop policy if exists products_all on public.products;
create policy products_all on public.products
  for all using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

-- ---- ingredients (kepemilikan lewat produk -> usaha) ----------------
drop policy if exists ingredients_all on public.ingredients;
create policy ingredients_all on public.ingredients
  for all using (
    exists (
      select 1 from public.products p
      where p.id = ingredients.product_id and public.owns_business(p.business_id)
    )
  )
  with check (
    exists (
      select 1 from public.products p
      where p.id = ingredients.product_id and public.owns_business(p.business_id)
    )
  );

-- ---- sales_channels -------------------------------------------------
drop policy if exists channels_all on public.sales_channels;
create policy channels_all on public.sales_channels
  for all using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

-- ---- product_channel_prices (lewat produk -> usaha) -----------------
drop policy if exists pcp_all on public.product_channel_prices;
create policy pcp_all on public.product_channel_prices
  for all using (
    exists (
      select 1 from public.products p
      where p.id = product_channel_prices.product_id and public.owns_business(p.business_id)
    )
  )
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_channel_prices.product_id and public.owns_business(p.business_id)
    )
  );

-- ---- sales ----------------------------------------------------------
drop policy if exists sales_all on public.sales;
create policy sales_all on public.sales
  for all using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

-- ---- salary_withdrawals ---------------------------------------------
drop policy if exists withdrawals_all on public.salary_withdrawals;
create policy withdrawals_all on public.salary_withdrawals
  for all using (public.owns_business(business_id))
  with check (public.owns_business(business_id));
