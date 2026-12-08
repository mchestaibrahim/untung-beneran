-- =====================================================================
-- Untung Beneran -- Tutup akses fungsi untuk pengunjung yang belum login.
-- Fungsi tetap bisa dipanggil user yang login (dibatasi owns_business di
-- dalamnya); owns_business juga dipakai policy RLS, jadi authenticated
-- tetap perlu EXECUTE.
-- =====================================================================

revoke execute on function public.owns_business(uuid) from public, anon;
revoke execute on function public.wallet_summary(uuid, date, date) from public, anon;
revoke execute on function public.withdraw_salary(uuid, bigint, date, text) from public, anon;

grant execute on function public.owns_business(uuid) to authenticated;
grant execute on function public.wallet_summary(uuid, date, date) to authenticated;
grant execute on function public.withdraw_salary(uuid, bigint, date, text) to authenticated;
