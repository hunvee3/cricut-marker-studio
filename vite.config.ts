import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Project Pages are served from https://<user>.github.io/<repo>/
  base: process.env.VITE_BASE_PATH || (process.env.GITHUB_PAGES === 'true' ? '/pnp-studio/' : '/'),
  plugins: [react()],
})
