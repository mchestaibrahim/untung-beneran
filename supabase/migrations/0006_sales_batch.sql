-- =====================================================================
-- Untung Beneran -- Rekap harian atomik (L7).
-- Semua baris rekap disimpan dalam SATU transaksi: satu baris gagal ->
-- tidak ada yang tersimpan, jadi tidak ada rekap setengah jadi.
--
-- Snapshot biaya (harga, komisi, kemasan, promo, HPP) dikirim klien dengan
-- rumus yang sama seperti createSale. Fungsi ini SECURITY DEFINER, jadi RLS
-- tidak ikut menjaga: kepemilikan usaha DAN kepemilikan produk/kanal
-- diperiksa sendiri di bawah (setara policy sales_all di 0005).
-- =====================================================================

create or replace function public.create_sales_batch(
  p_business_id uuid,
  p_rows        jsonb
)
returns setof public.sales
language plpgsql security definer volatile
set search_path = public as $$
declare
  v_count int;
  v_bad   int;
begin
  if not public.owns_business(p_business_id) then
    raise exception 'Akses ditolak';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'Data rekap tidak valid';
  end if;

  v_count := jsonb_array_length(p_rows);
  if v_count = 0 then
    raise exception 'Rekap kosong';
  end if;
  if v_count > 500 then
    raise exception 'Rekap terlalu besar (maks 500 baris)';
  end if;

  -- Produk & kanal wajib milik usaha yang sama (tidak boleh menunjuk data usaha lain).
  select count(*) into v_bad
  from jsonb_array_elements(p_rows) r
  where not exists (
          select 1 from public.products p
          where p.id = (r->>'product_id')::uuid and p.business_id = p_business_id)
     or not exists (
          select 1 from public.sales_channels c
          where c.id = (r->>'sales_channel_id')::uuid and c.business_id = p_business_id);
  if v_bad > 0 then
    raise exception 'Produk atau kanal tidak ditemukan di usaha ini';
  end if;

  -- Constraint tabel (quantity > 0, snapshot >= 0, komisi 0..1) tetap berlaku;
  -- pelanggaran satu baris membatalkan seluruh insert.
  return query
  insert into public.sales (
    business_id, product_id, sales_channel_id, quantity,
    selling_price_snapshot, commission_snapshot, packaging_cost_snapshot,
    seller_promotion_snapshot, hpp_snapshot, transaction_date, notes
  )
  select
    p_business_id,
    (r->>'product_id')::uuid,
    (r->>'sales_channel_id')::uuid,
    (r->>'quantity')::int,
    coalesce((r->>'selling_price_snapshot')::bigint, 0),
    coalesce((r->>'commission_snapshot')::numeric, 0),
    coalesce((r->>'packaging_cost_snapshot')::bigint, 0),
    coalesce((r->>'seller_promotion_snapshot')::bigint, 0),
    coalesce((r->>'hpp_snapshot')::bigint, 0),
    coalesce((r->>'transaction_date')::date, current_date),
    nullif(r->>'notes', '')
  from jsonb_array_elements(p_rows) r
  returning *;
end;
$$;

revoke execute on function public.create_sales_batch(uuid, jsonb) from public, anon;
grant execute on function public.create_sales_batch(uuid, jsonb) to authenticated;
