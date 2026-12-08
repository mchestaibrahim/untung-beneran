-- =====================================================================
-- Untung Beneran -- Perketat RLS: rujukan harus milik usaha yang sama.
-- Sebelumnya user bisa menyisipkan penjualan/harga kanal yang merujuk
-- product_id atau sales_channel_id milik usaha lain (data tidak bocor,
-- tapi baris jadi tidak konsisten). Policy baca (USING) tidak berubah.
-- =====================================================================

drop policy if exists sales_all on public.sales;
create policy sales_all on public.sales
  for all using (public.owns_business(business_id))
  with check (
    public.owns_business(business_id)
    and (product_id is null or exists (
      select 1 from public.products p
      where p.id = sales.product_id and p.business_id = sales.business_id
    ))
    and (sales_channel_id is null or exists (
      select 1 from public.sales_channels c
      where c.id = sales.sales_channel_id and c.business_id = sales.business_id
    ))
  );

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
      select 1
      from public.products p
      join public.sales_channels c on c.id = product_channel_prices.sales_channel_id
      where p.id = product_channel_prices.product_id
        and c.business_id = p.business_id
        and public.owns_business(p.business_id)
    )
  );
