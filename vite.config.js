import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
// Fase 4: library pihak ketiga dipisah per kelompok. Ukuran total sama, tapi potongan-potongannya
// diunduh paralel, dan karena jarang berubah, tetap di cache browser setelah deploy berikutnya.
// Recharts (+ d3) hanya dimuat saat grafik dibutuhkan (lihat DailyProfitChart yang di-lazy).
const VENDOR_GROUPS = [
  ['react', /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/],
  ['router', /[\\/]node_modules[\\/](react-router|react-router-dom|@remix-run)[\\/]/],
  ['supabase', /[\\/]node_modules[\\/](@supabase|iceberg-js)[\\/]/],
  ['charts', /[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|internmap|decimal\.js-light|react-smooth|recharts-scale|eventemitter3|lodash|es-toolkit)[\\/]/],
];

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const hit = VENDOR_GROUPS.find(([, re]) => re.test(id));
          return hit ? hit[0] : undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
