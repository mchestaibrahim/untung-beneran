-- =====================================================================
-- Untung Beneran -- Data demo
-- Jalankan di Supabase SQL Editor SETELAH semua migrasi (0001-0005).
--
-- Aman dijalankan berulang: data usaha demo dihapus lalu dibuat ulang,
-- jadi skrip ini juga berfungsi sebagai "reset demo".
-- Hanya menyentuh akun demo; data user lain tidak tersentuh.
--
-- Email & password harus sama dengan VITE_DEMO_EMAIL / VITE_DEMO_PASSWORD.
-- Transaksi dibuat relatif ke tanggal hari ini (sejak tanggal 1 bulan lalu).
-- =====================================================================

do $$
declare
  v_email    text := 'demo@untungbeneran.id';
  v_password text := 'demo12345';
  v_user     uuid;
  v_biz      uuid;

  -- produk: nama, harga dasar (offline), deskripsi
  v_prod_names  text[]   := array['Nasi Ayam Geprek', 'Mie Ayam Bakso', 'Nasi Goreng Spesial', 'Pisang Goreng Keju', 'Es Teh Manis'];
  v_prod_prices bigint[] := array[18000, 16000, 20000, 12000, 5000];
  v_prod_desc   text[]   := array['Ayam goreng tepung, sambal bawang', 'Mie ayam dengan 2 bakso', 'Nasi goreng telur + ayam suwir', 'Pisang kepok, keju parut, susu', 'Teh melati, gula pasir'];
  v_prod_ids    uuid[]   := '{}';

  -- kanal: nama, komisi, kemasan, promo seller, markup harga vs offline
  v_ch_names  text[]    := array['Toko Offline', 'GoFood', 'GrabFood', 'ShopeeFood', 'Shopee'];
  v_ch_comm   numeric[] := array[0, 0.20, 0.20, 0.18, 0.08];
  v_ch_pack   bigint[]  := array[0, 1500, 1500, 1500, 2000];
  v_ch_promo  bigint[]  := array[0, 1000, 0, 2000, 0];
  v_ch_markup numeric[] := array[1.00, 1.20, 1.20, 1.15, 1.10];
  v_ch_ids    uuid[]    := '{}';

  v_id    uuid;
  v_hpp   bigint[] := '{}';
  v_price bigint;
  v_qty   int;
  v_day   date;
  p int; c int; d int;

  v_month_start date := date_trunc('month', current_date)::date;
  v_prev_start  date := (date_trunc('month', current_date) - interval '1 month')::date;
  v_net   bigint;
  v_alloc bigint;
begin
  -- ---------------------------------------------------------------
  -- 1. Akun demo (buat bila belum ada)
  -- ---------------------------------------------------------------
  select id into v_user from auth.users where email = v_email;

  if v_user is null then
    v_user := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated', v_email,
      extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_user, v_user::text,
      jsonb_build_object('sub', v_user::text, 'email', v_email, 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;

  -- ---------------------------------------------------------------
  -- 2. Reset: hapus usaha demo lama (cascade ke semua tabel anak)
  -- ---------------------------------------------------------------
  delete from public.businesses where user_id = v_user;

  insert into public.businesses (user_id, business_name, reserve_percentage, salary_percentage, target_margin)
  values (v_user, 'Dapur Bu Rini (Demo)', 0.10, 0.50, 0.20)
  returning id into v_biz;

  -- ---------------------------------------------------------------
  -- 3. Produk + bahan
  -- ---------------------------------------------------------------
  for p in 1..array_length(v_prod_names, 1) loop
    insert into public.products (business_id, name, base_price, description)
    values (v_biz, v_prod_names[p], v_prod_prices[p], v_prod_desc[p])
    returning id into v_id;
    v_prod_ids := v_prod_ids || v_id;
  end loop;

  -- harga bahan per satuan beli, quantity_per_serving = pemakaian per porsi
  insert into public.ingredients (product_id, name, price, quantity_per_serving) values
    -- Nasi Ayam Geprek: 3.000 + 7.000 + 1.500 + 0,05x20.000(=1.000)  = 12.500
    (v_prod_ids[1], 'Nasi (porsi)',            3000, 1),
    (v_prod_ids[1], 'Ayam potong (potong)',    7000, 1),
    (v_prod_ids[1], 'Sambal bawang (porsi)',   1500, 1),
    (v_prod_ids[1], 'Minyak goreng (liter)',  20000, 0.05),
    -- Mie Ayam Bakso: 2.500 + 4.000 + 2x1.000 + 0,1x5.000(=500) + 1.000 = 10.000
    (v_prod_ids[2], 'Mie basah (porsi)',       2500, 1),
    (v_prod_ids[2], 'Ayam cincang (porsi)',    4000, 1),
    (v_prod_ids[2], 'Bakso (butir)',           1000, 2),
    (v_prod_ids[2], 'Sawi (ikat)',             5000, 0.1),
    (v_prod_ids[2], 'Kuah & bumbu (porsi)',    1000, 1),
    -- Nasi Goreng Spesial: 3.000 + 2.500 + 3.500 + 1.500 + 0,1x5.000(=500) = 11.000
    (v_prod_ids[3], 'Nasi (porsi)',            3000, 1),
    (v_prod_ids[3], 'Telur (butir)',           2500, 1),
    (v_prod_ids[3], 'Ayam suwir (porsi)',      3500, 1),
    (v_prod_ids[3], 'Bumbu nasgor (porsi)',    1500, 1),
    (v_prod_ids[3], 'Kerupuk (bungkus)',       5000, 0.1),
    -- Pisang Goreng Keju: 2x1.500 + 0,05x16.000(=800) + 0,02x125.000(=2.500) + 700 = 7.000
    (v_prod_ids[4], 'Pisang kepok (buah)',     1500, 2),
    (v_prod_ids[4], 'Tepung terigu (kg)',     16000, 0.05),
    (v_prod_ids[4], 'Keju cheddar (kg)',     125000, 0.02),
    (v_prod_ids[4], 'Susu kental manis (porsi)', 700, 1),
    -- Es Teh Manis: 0,02x15.000(=300) + 0,035x16.000(=560) + 340 = 1.200
    (v_prod_ids[5], 'Teh melati (pak 40 sachet)', 15000, 0.02),
    (v_prod_ids[5], 'Gula pasir (kg)',        16000, 0.035),
    (v_prod_ids[5], 'Es batu (porsi)',          340, 1);

  -- HPP per produk, dibulatkan sama persis seperti calculateHPP() di frontend
  for p in 1..array_length(v_prod_ids, 1) loop
    v_hpp := v_hpp || (
      select round(coalesce(sum(price * quantity_per_serving), 0))::bigint
      from public.ingredients where product_id = v_prod_ids[p]
    );
  end loop;

  -- ---------------------------------------------------------------
  -- 4. Kanal + harga jual per kanal (dibulatkan ke Rp500 terdekat)
  -- ---------------------------------------------------------------
  for c in 1..array_length(v_ch_names, 1) loop
    insert into public.sales_channels (business_id, name, commission_percentage, packaging_cost, seller_promotion)
    values (v_biz, v_ch_names[c], v_ch_comm[c], v_ch_pack[c], v_ch_promo[c])
    returning id into v_id;
    v_ch_ids := v_ch_ids || v_id;

    for p in 1..array_length(v_prod_ids, 1) loop
      insert into public.product_channel_prices (product_id, sales_channel_id, selling_price)
      values (v_prod_ids[p], v_id, (round(v_prod_prices[p] * v_ch_markup[c] / 500) * 500)::bigint);
    end loop;
  end loop;

  -- ---------------------------------------------------------------
  -- 5. Transaksi sejak tanggal 1 bulan lalu sampai hari ini (pola tetap/deterministik,
  --    bukan random, supaya angka demo sama setiap kali di-reset). Bulan lalu terisi penuh,
  --    jadi chip "vs 1–N bulan lalu" di Ringkasan selalu punya pembanding setara.
  -- ---------------------------------------------------------------
  for d in 0..(current_date - v_prev_start) loop
    v_day := current_date - d;
    for p in 1..array_length(v_prod_ids, 1) loop
      for c in 1..array_length(v_ch_ids, 1) loop
        v_qty := (d * 7 + p * 3 + c * 5) % 5;              -- 0..4, 0 = tidak ada penjualan
        if c = 1 then v_qty := v_qty + 3; end if;          -- offline paling ramai
        if c = 5 and p not in (4, 5) then v_qty := 0; end if; -- Shopee: hanya camilan & minuman
        if extract(isodow from v_day) in (6, 7) then v_qty := v_qty + (v_qty / 2); end if; -- akhir pekan
        continue when v_qty <= 0;

        select selling_price into v_price from public.product_channel_prices
        where product_id = v_prod_ids[p] and sales_channel_id = v_ch_ids[c];

        insert into public.sales (
          business_id, product_id, sales_channel_id, quantity,
          selling_price_snapshot, commission_snapshot, packaging_cost_snapshot,
          seller_promotion_snapshot, hpp_snapshot, transaction_date, notes
        ) values (
          v_biz, v_prod_ids[p], v_ch_ids[c], v_qty,
          v_price, v_ch_comm[c], v_ch_pack[c], v_ch_promo[c], v_hpp[p], v_day,
          case when v_qty >= 6 then 'Pesanan ramai' end
        );
      end loop;
    end loop;
  end loop;

  -- ---------------------------------------------------------------
  -- 6. Penarikan gaji -- selalu di bawah jatah gaji (rumus = wallet_summary)
  -- ---------------------------------------------------------------
  -- Bulan lalu: ambil 80% jatah
  select coalesce(sum(quantity * (selling_price_snapshot - hpp_snapshot
           - round(commission_snapshot * selling_price_snapshot)
           - packaging_cost_snapshot - seller_promotion_snapshot)), 0)::bigint
    into v_net
  from public.sales
  where business_id = v_biz and transaction_date >= v_prev_start and transaction_date < v_month_start;
  v_alloc := round(greatest(v_net, 0) * 0.50);
  if v_alloc > 0 then
    insert into public.salary_withdrawals (business_id, amount, withdrawal_date, notes)
    values (v_biz, round(v_alloc * 0.80), v_month_start - 1, 'Gaji akhir bulan');
  end if;

  -- Bulan berjalan: dua kali tarik (30% + 20% jatah) -> sisa gaji aman tetap ada
  select coalesce(sum(quantity * (selling_price_snapshot - hpp_snapshot
           - round(commission_snapshot * selling_price_snapshot)
           - packaging_cost_snapshot - seller_promotion_snapshot)), 0)::bigint
    into v_net
  from public.sales
  where business_id = v_biz and transaction_date >= v_month_start;
  v_alloc := round(greatest(v_net, 0) * 0.50);
  if v_alloc > 0 then
    insert into public.salary_withdrawals (business_id, amount, withdrawal_date, notes) values
      (v_biz, round(v_alloc * 0.30), least(v_month_start + 2, current_date), 'Belanja rumah'),
      (v_biz, round(v_alloc * 0.20), current_date, 'Uang sekolah anak');
  end if;

  raise notice 'Demo siap: % (usaha %)', v_email, v_biz;
end $$;
