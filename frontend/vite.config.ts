import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Work around broken source map published in lucide-react package.
    exclude: ['lucide-react'],
  },
})
