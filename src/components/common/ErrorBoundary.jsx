import { Component } from 'react';

// H9: error saat render tidak boleh berakhir di layar putih. Tampilkan apa yang terjadi,
// kenapa (sebisanya), dan langkah berikutnya. `resetKey` (mis. alamat halaman) berubah =
// coba render ulang, jadi pindah halaman lewat menu langsung memulihkan.
const isChunkError = (e) => /Loading chunk|dynamically imported module|Importing a module script failed|Failed to fetch/i
  .test(String(e?.message || e));

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Tetap tercatat di konsol untuk pengembang; pengguna melihat pesan biasa.
    console.error('Halaman gagal ditampilkan:', error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const chunk = isChunkError(error);
    return (
      <main className="flex min-h-[60vh] items-center justify-center p-6">
        <div role="alert" className="ub-card max-w-md p-6 text-center sm:p-8">
          <h1 className="text-xl font-bold">
            {chunk ? 'Halaman belum bisa diunduh' : 'Ada yang salah di halaman ini'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {chunk
              ? 'Biasanya karena sinyal putus atau aplikasi baru saja diperbarui. Data kamu aman.'
              : 'Halaman ini gagal ditampilkan. Data yang sudah tersimpan tetap aman.'}
            {' '}Coba muat ulang. Kalau masih terjadi, kembali ke Ringkasan.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" className="ub-btn-primary min-h-[44px]" onClick={() => window.location.reload()}>
              Muat ulang
            </button>
            <a href="/dashboard" className="ub-btn-secondary min-h-[44px]">Ke Ringkasan</a>
          </div>
        </div>
      </main>
    );
  }
}
