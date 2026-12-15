import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' → https://ssw3200-ops.github.io/ssuk-move/ 같은 서브패스에서도 자산 경로가 안 깨짐
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, assetsDir: 'assets', chunkSizeWarningLimit: 800 },
})
