import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: process.env.VITE_APP_BASE_PATH ?? '/hitster/',
  plugins: [vue()],
  test: { environment: 'jsdom' },
})
