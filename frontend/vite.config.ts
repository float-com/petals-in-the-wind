import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    plugins: [react()],
    // Keep the framework cacheable across story and layout updates.
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            curios: ['./src/art/CurioArt.tsx', './src/curios.ts'],
            workshop: ['./src/art/WorkshopArt.tsx', './src/furnitureLines.ts'],
          },
        },
      },
    },
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_TARGET || 'http://127.0.0.1:8000',
        },
      },
    },
  }
})
