import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const source = await readFile(new URL('../src/atlas.html', import.meta.url), 'utf8');
const template = await readFile(new URL('../src/site-shell.html', import.meta.url), 'utf8');
if (template.split('__ATLAS_FRAGMENT__').length !== 2) throw new Error('Invalid site shell placeholder');
for (const faction of ['horde', 'alliance']) {
  const name = faction === 'horde' ? 'Horde' : 'Alliance';
  const data = await readFile(new URL(`../src/data/${faction}.json`, import.meta.url));
  const atlas = JSON.parse(data);
  const images = {};
  for (const zone of atlas.zones) {
    const image = await readFile(new URL(`../src/maps/${zone.slug}.webp`, import.meta.url));
    images[zone.slug] = 'data:image/webp;base64,' + image.toString('base64');
  }
  const fragment = source.replace('__MAP_IMAGES__', JSON.stringify(images))
    .replace('__ATLAS_GZIP__', gzipSync(data, { level: 9 }).toString('base64'))
    .replaceAll('__FACTION_NAME__', name);
  const escaped = fragment.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
  const html = template.replace('__ATLAS_FRAGMENT__', escaped)
    .replaceAll('__FACTION_NAME__', name)
    .replace('__HORDE_CURRENT__', faction === 'horde' ? 'aria-current="page"' : '')
    .replace('__ALLIANCE_CURRENT__', faction === 'alliance' ? 'aria-current="page"' : '');
  if (/__(?:ATLAS|MAP_IMAGES|FACTION|HORDE_CURRENT|ALLIANCE_CURRENT)/.test(html)) throw new Error('Unfilled build placeholder');
  const filename = faction === 'horde' ? 'index.html' : 'alliance.html';
  await writeFile(new URL(`../${filename}`, import.meta.url), html);
  console.log(`Built ${filename} (${Buffer.byteLength(html)} bytes; ${atlas.levels.length} levels, ${atlas.zones.length} zones)`);
}
