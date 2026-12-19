import { newRooms, cottageImage } from './src/panoramas'
import { paintPanorama } from './src/art/panoramaArt'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Serve the same self-contained paintings in dev and in the static distribution.
function panoramas(): Plugin {
  const files = new Map(newRooms.map(room => [cottageImage(room), paintPanorama(room)]))
  return {
    name: 'cottage-panoramas',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const source = files.get(req.url?.split('?')[0] ?? '')
        if (!source || !['GET', 'HEAD'].includes(req.method ?? '')) return next()
        res.setHeader('Content-Type', 'image/svg+xml')
        res.end(req.method === 'HEAD' ? undefined : source)
      })
    },
    generateBundle() {
      for (const [path, source] of files) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source })
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    plugins: [react(), panoramas()],
    // Keep the framework cacheable across story and layout updates.
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            curios: ['./src/art/CurioArt.tsx', './src/curios.ts'],
            adornments: ['./src/art/TrinketArt.tsx', './src/art/landmarks.ts', './src/adornments.ts'],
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
