import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'

// https://astro.build/config
export default defineConfig({
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Lightning CSS folds animation-timeline into the animation shorthand,
      // which Chromium rejects; esbuild keeps the longhands separate.
      cssMinify: 'esbuild',
    },
  },
})
