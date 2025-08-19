import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    'process.env.VITE_GEOAPIFY_API_KEY': JSON.stringify(process.env.VITE_GEOAPIFY_API_KEY)
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Emergency App',
        short_name: 'Emergency',
        description: 'Find and alert nearby hospitals and police stations in emergencies.',
        theme_color: '#7c3aed',
        background_color: '#1e293b',
        display: 'standalone',
        start_url: '.',
        orientation: 'portrait',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    port: 5173,
    host: true,
    open: true
  }
});
