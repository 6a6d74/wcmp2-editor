import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative base so one build works at any path (root, GitHub Pages sub-path,
  // or bundled into another server's static folder). Override with VITE_BASE_PATH.
  base: process.env.VITE_BASE_PATH || './',
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
})
