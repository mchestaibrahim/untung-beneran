// Kerangka memuat yang bentuknya sama dengan halaman aslinya, jadi tidak ada
// lompatan tata letak saat data tiba. Kilau (shimmer) mati untuk "kurangi animasi".
export function Bone({ className = '' }) {
  return <span aria-hidden="true" className={`ub-skel block rounded-lg ${className}`} />;
}

function Loading({ children, className = '' }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">Memuat…</span>
      {children}
    </div>
  );
}

// Ringkasan: header, panel untung (blok hijau + pembagian), kartu kanal + grafik, transaksi.
// withHeader=false: hanya isi (dipakai saat ganti bulan; header + pemilih bulan tetap tampil).
export function DashboardSkeleton({ withHeader = true }) {
  return (
    <Loading className="space-y-6">
      {withHeader && (
        <div className="space-y-2">
          <Bone className="h-4 w-32" />
          <Bone className="h-8 w-56" />
        </div>
      )}
      <div className="ub-card overflow-hidden">
        <div className="space-y-4 bg-profit-strong/90 p-5 sm:p-7">
          <span aria-hidden="true" className="ub-skel-dark block h-4 w-40 rounded-lg" />
          <span aria-hidden="true" className="ub-skel-dark block h-12 w-64 max-w-full rounded-lg" />
          <span aria-hidden="true" className="ub-skel-dark mt-4 block h-2.5 w-full max-w-sm rounded-full" />
        </div>
        <div className="grid grid-cols-4 gap-2 border-t border-line bg-surface p-3 sm:px-5">
          {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-14 rounded-2xl" />)}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-12">
        <div className="ub-card space-y-4 p-5 md:col-span-6">
          <Bone className="h-5 w-40" />
          <Bone className="h-9 w-48" />
          <Bone className="h-2.5 w-full rounded-full" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-6">
          <Bone className="h-32 rounded-card" />
          <Bone className="h-32 rounded-card" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="ub-card space-y-4 p-5 lg:col-span-3">
          <Bone className="h-5 w-40" />
          {[0, 1, 2].map((i) => <Bone key={i} className="h-16 w-full" />)}
        </div>
        <div className="ub-card space-y-3 p-5 lg:col-span-2">
          <Bone className="h-5 w-32" />
          <div className="flex h-[220px] items-end gap-1.5 pt-4">
            {[40, 65, 30, 80, 55, 70, 45, 90, 60, 35].map((h, i) => (
              <span key={i} aria-hidden="true" className="ub-skel block flex-1 rounded-t" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </Loading>
  );
}

// Halaman lain: judul + tombol, lalu kisi kartu.
// variant="list" (M5): riwayat penjualan berupa baris-baris, bukan kisi kartu, agar kerangka
// cocok dengan bentuk halaman aslinya. Default "grid" untuk Produk/Kanal.
export function PageSkeleton({ variant = 'grid' }) {
  return (
    <Loading className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Bone className="h-8 w-48" />
          <Bone className="h-4 w-64 max-w-full" />
        </div>
        <Bone className="h-11 w-36 rounded-xl" />
      </div>
      {variant === 'list' ? (
        <div className="ub-card divide-y divide-line">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0 space-y-2">
                <Bone className="h-4 w-40" />
                <Bone className="h-3 w-56 max-w-full" />
              </div>
              <Bone className="h-6 w-24 shrink-0" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ub-card space-y-3 p-4">
              <Bone className="h-5 w-40" />
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((j) => <Bone key={j} className="h-12" />)}
              </div>
            </div>
          ))}
        </div>
      )}
    </Loading>
  );
}

// Dompet: kepala + pemilih bulan, 4 kartu angka, kartu pembagian (bar).
function WalletSkeleton() {
  return (
    <Loading className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2"><Bone className="h-8 w-48" /><Bone className="h-4 w-72 max-w-full" /></div>
        <Bone className="h-11 w-52 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="ub-card space-y-2 p-4"><Bone className="h-4 w-28" /><Bone className="h-7 w-32" /></div>
        ))}
      </div>
      <div className="ub-card space-y-3 p-5">
        <Bone className="h-5 w-40" /><Bone className="h-3 w-full rounded" />
        {[0, 1, 2].map((i) => <Bone key={i} className="h-4 w-full" />)}
      </div>
    </Loading>
  );
}

// Pengaturan / Bantuan: judul lalu bagian-bagian bertumpuk.
function SectionsSkeleton() {
  return (
    <Loading className="space-y-5">
      <div className="space-y-2"><Bone className="h-8 w-48" /><Bone className="h-4 w-64 max-w-full" /></div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="ub-card space-y-3 p-5">
          <Bone className="h-5 w-44" />
          <Bone className="h-4 w-full" /><Bone className="h-4 w-5/6" /><Bone className="h-11 w-full rounded-xl" />
        </div>
      ))}
    </Loading>
  );
}

// L12: kerangka per rute, supaya bentuk yang tampil selama memuat = bentuk halaman yang dituju.
export function RouteSkeleton({ pathname = '' }) {
  if (pathname.startsWith('/dashboard')) return <DashboardSkeleton />;
  if (pathname.startsWith('/penjualan')) return <PageSkeleton variant="list" />;
  if (pathname.startsWith('/dompet')) return <WalletSkeleton />;
  if (pathname.startsWith('/pengaturan') || pathname.startsWith('/bantuan')) return <SectionsSkeleton />;
  return <PageSkeleton />; // Produk, Kanal: kisi kartu
}

// Seluruh kerangka aplikasi (sidebar tinta + header HP + isi), dipakai saat sesi login
// masih dicek, supaya layar setelah login langsung berbentuk aplikasi.
export function AppShellSkeleton({ pathname = '' }) {
  return (
    <div className="min-h-screen bg-canvas">
      <aside aria-hidden="true" className="fixed inset-y-0 left-0 hidden w-64 bg-ink lg:block">
        <div className="px-5 py-5">
          <span className="text-lg font-extrabold text-white">Untung Beneran</span>
          <span className="ub-skel-dark mt-2 block h-3 w-28 rounded" />
        </div>
        <div className="space-y-2 px-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="ub-skel-dark block h-10 rounded-xl" />)}
        </div>
      </aside>
      <div className="lg:pl-64">
        <div aria-hidden="true" className="flex h-[60px] items-center gap-3 border-b border-line bg-white/90 px-4 lg:hidden">
          <Bone className="h-8 w-8" />
          <span className="font-bold text-brand-strong">Untung Beneran</span>
        </div>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <RouteSkeleton pathname={pathname} />
        </main>
      </div>
    </div>
  );
}
