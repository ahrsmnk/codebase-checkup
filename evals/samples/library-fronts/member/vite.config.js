import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({ base: '/member/', plugins: [vue()], server: { proxy: { '/api': 'http://localhost:4000' } } })
