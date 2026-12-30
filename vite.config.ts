import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Set BASE_PATH to deploy under a subpath, e.g. BASE_PATH=/maison-varelle/ for GitHub Pages.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
})
