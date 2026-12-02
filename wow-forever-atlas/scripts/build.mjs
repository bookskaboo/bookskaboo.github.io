import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const source = await readFile(new URL('../src/atlas.html', import.meta.url), 'utf8');
const template = await readFile(new URL('../src/site-shell.html', import.meta.url), 'utf8');
if (template.split('__ATLAS_FRAGMENT__').length !== 2) throw new Error('Invalid site shell placeholder');
const pages = [
  { key: 'horde', faction: 'horde', kind: 'Skinning & Mining', file: 'index.html', href: './' },
  { key: 'alliance', faction: 'alliance', kind: 'Skinning & Mining', file: 'alliance.html', href: 'alliance.html' },
  { key: 'cloth-horde', faction: 'horde', kind: 'Cloth', file: 'cloth-horde.html', href: 'cloth-horde.html' },
  { key: 'cloth-alliance', faction: 'alliance', kind: 'Cloth', file: 'cloth-alliance.html', href: 'cloth-alliance.html' },
  { key: 'clusters-horde', faction: 'horde', kind: 'Cloth, Herbs & Ore', file: 'clusters-horde.html', href: 'clusters-horde.html' },
  { key: 'clusters-alliance', faction: 'alliance', kind: 'Cloth, Herbs & Ore', file: 'clusters-alliance.html', href: 'clusters-alliance.html' },
];
for (const page of pages) {
  const { faction } = page;
  const name = faction === 'horde' ? 'Horde' : 'Alliance';
  const data = await readFile(new URL(`../src/data/${page.key}.json`, import.meta.url));
  const atlas = JSON.parse(data);
  const images = {};
  for (const zone of atlas.zones) {
    const image = await readFile(new URL(`../src/maps/${zone.slug}.webp`, import.meta.url));
    images[zone.slug] = 'data:image/webp;base64,' + image.toString('base64');
  }
  const fragment = source.replace('__MAP_IMAGES__', JSON.stringify(images))
    .replace('__ATLAS_GZIP__', gzipSync(data, { level: 9 }).toString('base64'))
    .replaceAll('__FACTION_NAME__', name).replaceAll('__ATLAS_KIND__', page.kind);
  const escaped = fragment.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
  const html = template.replace('__ATLAS_FRAGMENT__', escaped)
    .replaceAll('__FACTION_NAME__', name)
    .replaceAll('__ATLAS_KIND__', page.kind)
    .replace('__NAV_LINKS__', pages.map(p => `<a href="${p.href}"${p.key === page.key ? ' aria-current="page"' : ''}>${p.faction === 'horde' ? 'Horde' : 'Alliance'} · ${p.key.startsWith('clusters-') ? 'Clusters' : p.key.startsWith('cloth-') ? 'Cloth' : 'Skinning'}</a>`).join(''));
  if (/__(?:ATLAS|MAP_IMAGES|FACTION|HORDE_CURRENT|ALLIANCE_CURRENT)/.test(html)) throw new Error('Unfilled build placeholder');
  const filename = page.file;
  await writeFile(new URL(`../${filename}`, import.meta.url), html);
  console.log(`Built ${filename} (${Buffer.byteLength(html)} bytes; ${atlas.levels.length} levels, ${atlas.zones.length} zones)`);
}
