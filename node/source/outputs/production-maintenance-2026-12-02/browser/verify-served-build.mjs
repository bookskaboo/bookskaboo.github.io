import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../game/', import.meta.url);
const browser = JSON.parse(await readFile(new URL('verification.json', import.meta.url), 'utf8'));
const sourceComparison = JSON.parse(await readFile(new URL('../comparison.json', import.meta.url), 'utf8'));
for (const [file, expected] of Object.entries(sourceComparison.sourceSha256)) {
  const source = await readFile(new URL(`../../../src/simulation/${file}`, import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'), expected, `${file}: source changed since comparison`);
}
const files = ['index.html', ...(await readdir(new URL('assets/', root))).filter(file => /\.(js|css)$/.test(file)).map(file => `assets/${file}`)];
const results = [];
for (const file of files) {
  const response = await fetch(new URL(file, browser.url));
  assert.equal(response.status, 200, `${file}: HTTP status`);
  const served = Buffer.from(await response.arrayBuffer());
  const local = await readFile(new URL(file, root));
  const sha256 = createHash('sha256').update(served).digest('hex');
  assert.equal(sha256, createHash('sha256').update(local).digest('hex'), `${file}: served asset differs`);
  results.push({ file, sha256 });
}
const html = await readFile(new URL('index.html', root), 'utf8');
assert.ok(browser.scripts.length > 0);
for (const script of browser.scripts) assert.ok(html.includes(script), `Observed browser script ${script} must belong to the frozen build`);
await writeFile(new URL('build-identity.json', import.meta.url), JSON.stringify({
  url: browser.url, allMatch: true, sourceComparisonMatches: true, files: results,
  scope: 'Observed browser entry script matches the frozen production build; served HTML and every emitted JavaScript/CSS asset match local SHA-256. Relevant simulation/test source matches the frozen comparison record. Not a live publication.',
}, null, 2));
console.log(`Verified served HTML and ${results.length - 1} JavaScript/CSS assets; simulation/test source hashes match.`);
