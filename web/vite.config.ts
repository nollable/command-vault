import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    // När du kör "npm run dev" skickas /api vidare till API:et, precis som nginx gör i Docker
    proxy: { '/api': 'http://localhost:5000' },
  },
  test: { environment: 'jsdom' },
})
