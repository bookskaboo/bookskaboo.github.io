import { build } from 'vite';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const variant = process.argv[2];
if (!['original', 'candidate'].includes(variant)) throw new Error('Choose original or candidate.');
const directory = new URL('./', import.meta.url);
if (variant === 'original') {
  // Refuse to replace the frozen original with later code.
  await mkdir(new URL('original-bundle/', directory));
  const hashes = {};
  for (const file of ['engine.ts', 'progression.ts']) {
    const source = new URL(`../../src/simulation/${file}`, directory);
    hashes[file] = createHash('sha256').update(await readFile(source)).digest('hex');
    await copyFile(source, new URL(`original-bundle/${file}`, directory));
  }
  await writeFile(new URL('original-bundle/source-hashes.json', directory), JSON.stringify(hashes, null, 2));
}
await build({
  configFile: false,
  logLevel: 'error',
  build: {
    ssr: fileURLToPath(new URL('comparisonEntry.ts', directory)),
    outDir: fileURLToPath(new URL(`${variant}-bundle/`, directory)),
    emptyOutDir: false,
    minify: false,
    rollupOptions: { output: { entryFileNames: 'engine.mjs' } },
  },
});
console.log(`Built ${variant} comparison module.`);
