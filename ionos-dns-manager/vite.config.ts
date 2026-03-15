import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Strip browser-only headers that cause IONOS API to reject requests with 403
function stripBrowserHeaders(proxyReq: import('http').ClientRequest) {
  proxyReq.removeHeader('origin')
  proxyReq.removeHeader('referer')
}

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
        configure: (proxy) => { proxy.on('proxyReq', stripBrowserHeaders) },
      },
      '/api-domains': {
        target: 'https://api.hosting.ionos.com/domains/v1',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api-domains/, ''),
        configure: (proxy) => { proxy.on('proxyReq', stripBrowserHeaders) },
      },
      '/api': {
        target: 'https://api.hosting.ionos.com/dns/v1',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
        configure: (proxy) => { proxy.on('proxyReq', stripBrowserHeaders) },
      },
    },
  },
})
