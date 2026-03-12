import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api-ssl': {
        target: 'https://api.hosting.ionos.com/ssl',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api-ssl/, ''),
      },
      '/api-domains': {
        target: 'https://api.hosting.ionos.com/domains/v1',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api-domains/, ''),
      },
      '/api': {
        target: 'https://api.hosting.ionos.com/dns/v1',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
    },
  },
})
