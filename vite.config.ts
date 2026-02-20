/**
 * @file Vite configuration — React plugin + API proxy.
 *
 * The dev server proxies `/api/*` to the FastAPI backend at `http://127.0.0.1:8000`.
 * This avoids CORS issues and lets the frontend use `BASE_URL = ''` in the API client.
 * External devices access both the frontend and API through Vite's port (5173).
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
