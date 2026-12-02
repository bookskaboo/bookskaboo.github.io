import { build } from 'vite';
import path from 'node:path';
const root = path.resolve('outputs/node-interface-release-2026-12-02/repo/node/source');
await build({ root, configFile: path.join(root, 'vite.config.ts'), base: './', logLevel: 'error', build: {
  outDir: path.resolve('outputs/node-interface-release-2026-12-02/author'),
  rollupOptions: { input: path.join(root, 'previews/efficiency-info/index.html') },
} });
console.log('Built the isolated actual-component author page.');
