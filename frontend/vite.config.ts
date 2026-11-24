import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) {
            return 'three'
          }
          if (
            id.includes('/node_modules/@react-three/fiber/') ||
            id.includes('/node_modules/@react-three/drei/')
          ) {
            return 'r3f-drei'
          }
          if (
            id.includes('/node_modules/postprocessing/') ||
            id.includes('/node_modules/@react-three/postprocessing/')
          ) {
            return 'postprocessing'
          }
        },
      },
    },
  },
})

