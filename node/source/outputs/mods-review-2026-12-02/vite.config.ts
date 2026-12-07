import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], base: './', build: { target: 'esnext', outDir: 'outputs/mods-review-2026-12-02/dist', rollupOptions: { input: 'outputs/mods-review-2026-12-02/index.html' } }, optimizeDeps: { entries: ['outputs/mods-review-2026-12-02/index.html'] }, server: { host: '127.0.0.1', port: 4181, strictPort: true } });
