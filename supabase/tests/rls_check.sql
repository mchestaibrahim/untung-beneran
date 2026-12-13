-- =====================================================================
-- Untung Beneran -- Uji RLS: pengguna B tidak bisa menyentuh data usaha A.
--
-- CARA MENJALANKAN
--   Supabase Dashboard -> SQL Editor -> tempel seluruh file ini -> Run.
--   (atau: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_check.sql)
--   Jalankan SETELAH migrasi 0001-0007.
--
-- AMAN: semuanya di dalam BEGIN ... ROLLBACK. Pengguna A/B dan data uji
-- tidak pernah tersimpan; data asli tidak disentuh.
--
-- HASIL YANG DIHARAPKAN
--   * Tab "Messages"/output berisi baris NOTICE "LULUS: ..." (39 baris) lalu
--     "SEMUA LULUS". Tidak ada ERROR.
--   * Kalau ada kebocoran, skrip berhenti dengan ERROR "GAGAL: ..." yang
--     menyebut tabel/operasi yang bocor. Jangan rilis sebelum itu dibetulkan.
--
-- Yang diuji untuk B terhadap data A:
--   SELECT / INSERT / UPDATE / DELETE di businesses, products, ingredients,
--   product_channel_prices, sales_channels, sales, salary_withdrawals,
--   operating_expenses;
--   memanggil wallet_summary, withdraw_salary, create_sales_batch,
--   copy_recurring_expenses untuk usaha A.
-- Kontrol positif: B tetap bisa membaca usahanya sendiri (membuktikan peran &
-- klaim JWT benar-benar berlaku, jadi "0 baris" bukan karena salah setel).
-- =====================================================================

begin;

-- ---- 1. Siapkan data uji (sebagai pemilik database) ------------------
insert into auth.users (id, email, aud, role) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'rls-a@uji.local', 'authenticated', 'authenticated'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'rls-b@uji.local', 'authenticated', 'authenticated');

insert into public.businesses (id, user_id, business_name) values
  ('a0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Usaha A'),
  ('b0000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Usaha B');

insert into public.products (id, business_id, name, base_price) values
  ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Produk A', 20000),
  ('b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Produk B', 15000);
insert into public.ingredients (id, product_id, name, price) values
  ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 'Bahan A', 9000);
insert into public.sales_channels (id, business_id, name) values
  ('a0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'Kanal A'),
  ('b0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000001', 'Kanal B');
insert into public.product_channel_prices (id, product_id, sales_channel_id, selling_price) values
  ('a0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000004', 22000);
insert into public.sales (id, business_id, product_id, sales_channel_id, quantity, selling_price_snapshot) values
  ('a0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000004', 2, 20000);
insert into public.salary_withdrawals (id, business_id, amount) values
  ('a0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 1000);
insert into public.operating_expenses (id, business_id, amount, category, is_recurring) values
  ('a0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000001', 500000, 'sewa', true);

-- ---- 2. Masuk sebagai pengguna B -------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-0000-0000-0000-00000000000b","role":"authenticated"}', true);

do $$
declare
  n int;
  t text;
  -- tabel -> id baris milik A
  rows_a constant text[][] := array[
    ['businesses',             'a0000000-0000-0000-0000-000000000001'],
    ['products',               'a0000000-0000-0000-0000-000000000002'],
    ['ingredients',            'a0000000-0000-0000-0000-000000000003'],
    ['sales_channels',         'a0000000-0000-0000-0000-000000000004'],
    ['product_channel_prices', 'a0000000-0000-0000-0000-000000000005'],
    ['sales',                  'a0000000-0000-0000-0000-000000000006'],
    ['salary_withdrawals',     'a0000000-0000-0000-0000-000000000007'],
    ['operating_expenses',     'a0000000-0000-0000-0000-000000000008']
  ];
  i int;
  id_a text;
  col text;
begin
  -- Kontrol positif
  select count(*) into n from public.businesses where id = 'b0000000-0000-0000-0000-000000000001';
  if n <> 1 then raise exception 'GAGAL: kontrol positif, B tidak bisa membaca usahanya sendiri (setelan peran/JWT salah)'; end if;
  raise notice 'LULUS: kontrol positif, B membaca usahanya sendiri';

  for i in 1 .. array_length(rows_a, 1) loop
    t := rows_a[i][1];
    id_a := rows_a[i][2];

    -- SELECT: harus 0 baris
    execute format('select count(*) from public.%I where id = %L', t, id_a) into n;
    if n <> 0 then raise exception 'GAGAL: B bisa SELECT %', t; end if;
    raise notice 'LULUS: B tidak bisa SELECT %', t;

    -- UPDATE: harus 0 baris terdampak (RLS menyaring diam-diam)
    col := case t
      when 'businesses' then 'business_name'
      when 'ingredients' then 'name'
      when 'products' then 'name'
      when 'sales_channels' then 'name'
      else null end;
    if col is not null then
      execute format('update public.%I set %I = %L where id = %L', t, col, 'diretas B', id_a);
    elsif t = 'product_channel_prices' then
      execute format('update public.%I set selling_price = 1 where id = %L', t, id_a);
    elsif t = 'sales' then
      execute format('update public.%I set quantity = 99 where id = %L', t, id_a);
    else
      execute format('update public.%I set amount = 1 where id = %L', t, id_a);
    end if;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'GAGAL: B bisa UPDATE %', t; end if;
    raise notice 'LULUS: B tidak bisa UPDATE %', t;

    -- DELETE: harus 0 baris terdampak
    execute format('delete from public.%I where id = %L', t, id_a);
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'GAGAL: B bisa DELETE %', t; end if;
    raise notice 'LULUS: B tidak bisa DELETE %', t;
  end loop;

  -- INSERT ke usaha A: harus ditolak policy (ERROR 42501)
  begin
    insert into public.businesses (user_id, business_name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'atas nama A');
    raise exception 'GAGAL: B bisa INSERT businesses atas nama A';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT businesses atas nama A';
  end;
  begin
    insert into public.products (business_id, name) values ('a0000000-0000-0000-0000-000000000001', 'sisipan B');
    raise exception 'GAGAL: B bisa INSERT products';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT products';
  end;
  begin
    insert into public.ingredients (product_id, name) values ('a0000000-0000-0000-0000-000000000002', 'sisipan B');
    raise exception 'GAGAL: B bisa INSERT ingredients';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT ingredients';
  end;
  begin
    insert into public.sales_channels (business_id, name) values ('a0000000-0000-0000-0000-000000000001', 'sisipan B');
    raise exception 'GAGAL: B bisa INSERT sales_channels';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT sales_channels';
  end;
  begin
    insert into public.product_channel_prices (product_id, sales_channel_id, selling_price)
    values ('a0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000004', 1);
    raise exception 'GAGAL: B bisa INSERT product_channel_prices';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT product_channel_prices';
  end;
  begin
    insert into public.sales (business_id, product_id, sales_channel_id, quantity)
    values ('a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000004', 1);
    raise exception 'GAGAL: B bisa INSERT sales ke usaha A';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT sales ke usaha A';
  end;
  begin
    -- Usahanya sendiri, tapi menunjuk produk milik A (dijaga 0005).
    insert into public.sales (business_id, product_id, sales_channel_id, quantity)
    values ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000004', 1);
    raise exception 'GAGAL: B bisa INSERT sales yang menunjuk produk A';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT sales yang menunjuk produk A';
  end;
  begin
    insert into public.salary_withdrawals (business_id, amount) values ('a0000000-0000-0000-0000-000000000001', 1);
    raise exception 'GAGAL: B bisa INSERT salary_withdrawals';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT salary_withdrawals';
  end;
  begin
    insert into public.operating_expenses (business_id, amount, category)
    values ('a0000000-0000-0000-0000-000000000001', 1, 'sewa');
    raise exception 'GAGAL: B bisa INSERT operating_expenses';
  exception when insufficient_privilege then raise notice 'LULUS: B tidak bisa INSERT operating_expenses';
  end;

  -- RPC untuk usaha A: harus "Akses ditolak"
  begin
    perform * from public.wallet_summary('a0000000-0000-0000-0000-000000000001', '2000-01-01', '2100-01-01');
    raise exception 'GAGAL: B bisa memanggil wallet_summary usaha A';
  exception when others then
    if sqlerrm like 'GAGAL%' then raise; end if;
    raise notice 'LULUS: wallet_summary usaha A ditolak (%)', sqlerrm;
  end;
  begin
    perform public.withdraw_salary('a0000000-0000-0000-0000-000000000001', 1);
    raise exception 'GAGAL: B bisa memanggil withdraw_salary usaha A';
  exception when others then
    if sqlerrm like 'GAGAL%' then raise; end if;
    raise notice 'LULUS: withdraw_salary usaha A ditolak (%)', sqlerrm;
  end;
  begin
    perform * from public.create_sales_batch('a0000000-0000-0000-0000-000000000001',
      '[{"product_id":"a0000000-0000-0000-0000-000000000002","sales_channel_id":"a0000000-0000-0000-0000-000000000004","quantity":1}]');
    raise exception 'GAGAL: B bisa memanggil create_sales_batch usaha A';
  exception when others then
    if sqlerrm like 'GAGAL%' then raise; end if;
    raise notice 'LULUS: create_sales_batch usaha A ditolak (%)', sqlerrm;
  end;
  begin
    -- Usahanya sendiri, tapi produk & kanal milik A: harus ditolak juga.
    perform * from public.create_sales_batch('b0000000-0000-0000-0000-000000000001',
      '[{"product_id":"a0000000-0000-0000-0000-000000000002","sales_channel_id":"a0000000-0000-0000-0000-000000000004","quantity":1}]');
    raise exception 'GAGAL: create_sales_batch B menerima produk/kanal milik A';
  exception when others then
    if sqlerrm like 'GAGAL%' then raise; end if;
    raise notice 'LULUS: create_sales_batch B menolak produk/kanal milik A (%)', sqlerrm;
  end;
  begin
    perform * from public.copy_recurring_expenses('a0000000-0000-0000-0000-000000000001', '2000-01-01', '2000-02-01');
    raise exception 'GAGAL: B bisa memanggil copy_recurring_expenses usaha A';
  exception when others then
    if sqlerrm like 'GAGAL%' then raise; end if;
    raise notice 'LULUS: copy_recurring_expenses usaha A ditolak (%)', sqlerrm;
  end;

  raise notice 'SEMUA LULUS';
end $$;

rollback;
