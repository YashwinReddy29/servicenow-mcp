import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3002,
    proxy: {
      '/api':    { target: 'http://localhost:8007', rewrite: p => p.replace(/^\/api/, '') },
      '/triage': { target: 'http://localhost:8006', rewrite: p => p.replace(/^\/triage/, '') },
    }
  }
})