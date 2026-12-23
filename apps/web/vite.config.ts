import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { appVersion } from './plugins/app-version.ts'
import { boardFonts } from './plugins/board-fonts.ts'
import { guideFiles } from './plugins/guide-files.ts'
import { licences } from './plugins/licences.ts'

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      generatedRouteTree: './src/route-tree.gen.ts',
    }),
    react(),
    tailwindcss(),
    guideFiles(),
    boardFonts(),
    licences(),
    appVersion(),
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:3000',
      '/.well-known': 'http://127.0.0.1:3000',
    },
    warmup: { clientFiles: ['./src/features/document/docs-screen.tsx'] },
  },
})
