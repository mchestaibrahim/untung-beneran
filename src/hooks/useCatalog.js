import { useCallback, useEffect, useState } from 'react';
import { listProducts } from '../services/productService.js';
import { listChannels } from '../services/channelService.js';

// Produk & kanal per usaha, di-cache di memori dan dibagi antarhalaman. Form penjualan di
// Ringkasan memakainya supaya tidak memuat ulang setiap kali dibuka.
// Halaman Produk/Kanal memanggil invalidateCatalog() setelah simpan/hapus.
const cache = new Map(); // businessId -> { data?: {products, channels}, promise?: Promise }

function fetchCatalog(businessId) {
  const entry = cache.get(businessId) || {};
  if (entry.data) return Promise.resolve(entry.data);
  if (!entry.promise) {
    entry.promise = Promise.all([listProducts(businessId), listChannels(businessId)])
      .then(([products, channels]) => {
        const data = { products, channels };
        cache.set(businessId, { data });
        return data;
      })
      .catch((e) => { cache.delete(businessId); throw e; });
    cache.set(businessId, entry);
  }
  return entry.promise;
}

/** Simpan hasil muat yang sudah ada (mis. dari halaman Penjualan) ke cache. */
export function primeCatalog(businessId, data) {
  if (businessId) cache.set(businessId, { data });
}

/** Kosongkan cache usaha ini; pemakaian berikutnya memuat ulang. */
export function invalidateCatalog(businessId) {
  cache.delete(businessId);
}

export function useCatalog(businessId, { enabled = true } = {}) {
  const [state, setState] = useState(() => ({
    data: cache.get(businessId)?.data || null, loading: false, error: null,
  }));

  const load = useCallback(async () => {
    if (!businessId) return null;
    setState((s) => ({ ...s, loading: !s.data, error: null }));
    try {
      const data = await fetchCatalog(businessId);
      setState({ data, loading: false, error: null });
      return data;
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }));
      return null;
    }
  }, [businessId]);

  useEffect(() => { if (enabled) load(); }, [enabled, load]);

  return {
    products: state.data?.products || [],
    channels: state.data?.channels || [],
    ready: Boolean(state.data),
    loading: state.loading,
    error: state.error,
    reload: load,
  };
}
