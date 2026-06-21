import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function cleanAssetsPlugin() {
  return {
    name: 'clean-assets-plugin',
    buildStart() {
      const assetsDir = path.resolve(__dirname, '../backend/public/assets');
      if (fs.existsSync(assetsDir)) {
        fs.rmSync(assetsDir, { recursive: true, force: true });
        console.log('Cleaned old assets directory');
      }
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cleanAssetsPlugin()],
  build: {
    outDir: '../backend/public',
    emptyOutDir: false,
  },
  server: {
    proxy: {
      '/uploads': {
        target: 'http://localhost:5050',
        changeOrigin: true
      }
    }
  }
})
