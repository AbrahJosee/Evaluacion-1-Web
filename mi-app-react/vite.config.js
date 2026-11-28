import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  server: {
    // Opcional: con VITE_API_URL=/api/v1 el front llama a la API por este proxy (mismo origen).
    proxy: { '/api': 'http://localhost:8081' },
  },
  build: {
    rollupOptions: {
      input: {
        sitio: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin.html', import.meta.url)),
      },
    },
  },
});
