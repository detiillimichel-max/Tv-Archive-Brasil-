import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: '/Tv-Archive-Brasil-/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: 'app.html',
    },
  },
})
