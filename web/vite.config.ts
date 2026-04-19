import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;

          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router-dom/') ||
            id.includes('/scheduler/')
          ) {
            return 'vendor-react';
          }

          if (id.includes('/framer-motion/') || id.includes('/lucide-react/')) {
            return 'vendor-ui';
          }

          if (
            id.includes('/@supabase/') ||
            id.includes('/firebase/') ||
            id.includes('/axios/')
          ) {
            return 'vendor-data';
          }

          if (id.includes('/recharts/')) {
            return 'vendor-charts';
          }

          return 'vendor-misc';
        },
      },
    },
  },
  server: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
      "Cross-Origin-Embedder-Policy": "unsafe-none"
    }
  }
})
