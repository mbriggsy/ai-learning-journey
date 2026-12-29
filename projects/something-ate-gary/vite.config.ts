import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        phone: resolve(import.meta.dirname, 'index.html'),
        tv: resolve(import.meta.dirname, 'tv.html'),
      },
    },
  },
})
