import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localFilesPlugin } from './vite-plugin-local-files'

// https://vite.dev/config/
export default defineConfig({
  // Project Pages are served from https://<user>.github.io/<repo>/
  base: process.env.GITHUB_PAGES === 'true' ? '/cricut-marker-studio/' : '/',
  plugins: [react(), localFilesPlugin()],
})
