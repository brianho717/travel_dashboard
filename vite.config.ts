import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Use relative base so the bundle deploys cleanly on GitHub Pages (/travel_dashboard/),
// Vercel, Netlify, or local preview without broken asset paths.
export default defineConfig({
  base: './',
  plugins: [react()],
})
