import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    host: true
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('firebase')) return 'vendor_firebase';
          if (id.includes('chart.js') || id.includes('chartjs') || id.includes('hammerjs')) return 'vendor_charts';
          if (id.includes('xlsx')) return 'vendor_xlsx';
          if (id.includes('html2canvas')) return 'vendor_capture';
          return 'vendor_core';
        }
      }
    }
  }
});
