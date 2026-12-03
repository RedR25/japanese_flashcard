import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import seo from './seo/build.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seo()], // seo: prerendered landing page and crawler files, written into dist after the build
  // Dev: same-origin /api like production (where Vercel rewrites /api to Railway).
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
