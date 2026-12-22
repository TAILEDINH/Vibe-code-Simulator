import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const resolvedEdition = process.env.VITE_APP_EDITION?.trim() || 'full';
const isDemoBuild = resolvedEdition === 'demo';
const resolvedOutDir = isDemoBuild ? 'dist-demo' : 'dist';

export default defineConfig(({ mode }) => ({
  base: './',
  define:
    mode === 'test'
      ? undefined
      : {
          'import.meta.env.VITE_APP_EDITION': JSON.stringify(resolvedEdition),
        },
  build: {
    outDir: resolvedOutDir,
  },
  plugins: [
    react(),
    {
      name: 'copy-unbundled-src-assets',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) {
          return;
        }
        const distDir = path.resolve(__dirname, resolvedOutDir);
        const srcAssets = path.resolve(__dirname, 'src/assets');
        const distAssets = path.resolve(distDir, 'src/assets');
        if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}));
