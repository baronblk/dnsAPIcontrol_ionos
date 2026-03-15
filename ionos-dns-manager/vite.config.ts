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
    // In development, proxy all backend routes to the local server process
    proxy: {
      '/auth': { target: 'http://localhost:3000', changeOrigin: true },
      '/profile': { target: 'http://localhost:3000', changeOrigin: true },
      '/admin': { target: 'http://localhost:3000', changeOrigin: true },
      '/app-data': { target: 'http://localhost:3000', changeOrigin: true },
      '/api-ssl': { target: 'http://localhost:3000', changeOrigin: true },
      '/api-domains': { target: 'http://localhost:3000', changeOrigin: true },
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})
