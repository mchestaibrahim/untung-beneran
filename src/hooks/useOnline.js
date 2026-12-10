import { useEffect, useState } from 'react';

// Status jaringan dari browser. navigator.onLine bisa "true" padahal internet mati (Wi-Fi tanpa
// kuota), jadi ini hanya penanda cepat; gagal simpan tetap ditangani pesan error masing-masing.
export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return online;
}
