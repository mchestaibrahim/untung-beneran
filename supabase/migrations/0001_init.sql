-- =====================================================================
-- Untung Beneran -- Skema database (PostgreSQL / Supabase)
-- Migrasi 0001: tabel inti + relasi + index + constraint
-- Semua nilai uang disimpan sebagai BIGINT (integer rupiah).
-- Persentase disimpan sebagai NUMERIC desimal (0.20 = 20%).
-- =====================================================================

-- Ekstensi UUID (Supabase biasanya sudah ada; aman bila diulang)
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- businesses : satu usaha per user (1:1 lewat user_id)
-- ---------------------------------------------------------------------
create table if not exists public.businesses (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users (id) on delete cascade,
  business_name      text not null,
  reserve_percentage numeric(5,4) not null default 0.10 check (reserve_percentage >= 0 and reserve_percentage <= 1),
  salary_percentage  numeric(5,4) not null default 0.50 check (salary_percentage  >= 0 and salary_percentage  <= 1),
  target_margin      numeric(5,4) not null default 0.20 check (target_margin       >= 0 and target_margin       <= 1),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint businesses_alloc_check check (reserve_percentage + salary_percentage <= 1),
  constraint businesses_one_per_user unique (user_id)
);

-- ---------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name        text not null,
  base_price  bigint not null default 0 check (base_price >= 0),
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_products_business on public.products (business_id);

-- ---------------------------------------------------------------------
-- ingredients (bahan per produk)
-- ---------------------------------------------------------------------
create table if not exists public.ingredients (
  id                   uuid primary key default gen_random_uuid(),
  product_id           uuid not null references public.products (id) on delete cascade,
  name                 text not null,
  price                bigint not null default 0 check (price >= 0),
  quantity_per_serving numeric(10,3) not null default 1 check (quantity_per_serving >= 0),
  created_at           timestamptz not null default now()
);
create index if not exists idx_ingredients_product on public.ingredients (product_id);

-- ---------------------------------------------------------------------
-- sales_channels (kanal penjualan + setelan komisi)
-- ---------------------------------------------------------------------
create table if not exists public.sales_channels (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references public.businesses (id) on delete cascade,
  name                  text not null,
  commission_percentage numeric(5,4) not null default 0 check (commission_percentage >= 0 and commission_percentage <= 1),
  packaging_cost        bigint not null default 0 check (packaging_cost >= 0),
  seller_promotion      bigint not null default 0 check (seller_promotion >= 0),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index if not exists idx_channels_business on public.sales_channels (business_id);

-- ---------------------------------------------------------------------
-- product_channel_prices (harga jual produk per kanal)
-- ---------------------------------------------------------------------
create table if not exists public.product_channel_prices (
  id               uuid primary key default gen_random_uuid(),
  product_id       uuid not null references public.products (id) on delete cascade,
  sales_channel_id uuid not null references public.sales_channels (id) on delete cascade,
  selling_price    bigint not null default 0 check (selling_price >= 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint pcp_unique unique (product_id, sales_channel_id)
);
create index if not exists idx_pcp_product on public.product_channel_prices (product_id);
create index if not exists idx_pcp_channel on public.product_channel_prices (sales_channel_id);

-- ---------------------------------------------------------------------
-- sales (transaksi penjualan dengan SNAPSHOT biaya saat transaksi)
-- Snapshot menjaga riwayat tetap akurat walau harga/HPP berubah nanti.
-- ---------------------------------------------------------------------
create table if not exists public.sales (
  id                       uuid primary key default gen_random_uuid(),
  business_id              uuid not null references public.businesses (id) on delete cascade,
  product_id               uuid references public.products (id) on delete set null,
  sales_channel_id         uuid references public.sales_channels (id) on delete set null,
  quantity                 integer not null check (quantity > 0),
  selling_price_snapshot   bigint not null default 0 check (selling_price_snapshot >= 0),
  commission_snapshot      numeric(5,4) not null default 0 check (commission_snapshot >= 0 and commission_snapshot <= 1),
  packaging_cost_snapshot  bigint not null default 0 check (packaging_cost_snapshot >= 0),
  seller_promotion_snapshot bigint not null default 0 check (seller_promotion_snapshot >= 0),
  hpp_snapshot             bigint not null default 0 check (hpp_snapshot >= 0),
  transaction_date         date not null default current_date,
  notes                    text,
  created_at               timestamptz not null default now()
);
create index if not exists idx_sales_business on public.sales (business_id);
create index if not exists idx_sales_date     on public.sales (business_id, transaction_date);
create index if not exists idx_sales_channel  on public.sales (sales_channel_id);

-- ---------------------------------------------------------------------
-- salary_withdrawals (penarikan gaji pemilik)
-- ---------------------------------------------------------------------
create table if not exists public.salary_withdrawals (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses (id) on delete cascade,
  amount          bigint not null check (amount > 0),
  withdrawal_date date not null default current_date,
  notes           text,
  created_at      timestamptz not null default now()
);
create index if not exists idx_withdrawals_business on public.salary_withdrawals (business_id);

-- ---------------------------------------------------------------------
-- Trigger updated_at
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql
set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['businesses','products','sales_channels','product_channel_prices'] loop
    execute format(
      'drop trigger if exists trg_touch_%1$s on public.%1$s;
       create trigger trg_touch_%1$s before update on public.%1$s
       for each row execute function public.touch_updated_at();', t);
  end loop;
end $$;
