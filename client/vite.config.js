import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  // In dev, send API calls to the running Docker stack.
  server: { proxy: { '/api': 'http://127.0.0.1:8090' } },
})
