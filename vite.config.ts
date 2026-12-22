import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const base = process.env.PUBLIC_BASE || '/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
})
