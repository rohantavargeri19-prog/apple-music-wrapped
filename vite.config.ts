import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `base: './'` keeps asset paths relative so the build works on GitHub Pages
// (served from /<repo>/) as well as on any static host.
export default defineConfig({
  plugins: [react()],
  base: './',
  test: {
    environment: 'node',
  },
} as never)
