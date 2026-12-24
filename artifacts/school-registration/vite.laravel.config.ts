import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = import.meta.dirname;

export default defineConfig({
  base: '/build/',
  publicDir: false,
  plugins: [react()],
  build: {
    manifest: true,
    outDir: resolve(root, 'public/build'),
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(root, 'resources/js/main.tsx'),
      output: {
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
