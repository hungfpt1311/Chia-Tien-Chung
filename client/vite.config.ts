import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The client always calls relative /api/* URLs; Vite forwards them to Express in dev.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.CLIENT_PORT ?? 5173), // Playwright starts a second copy on another port
    strictPort: true,
    proxy: { '/api': process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3000' },
  },
})
