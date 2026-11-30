import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile(new URL('../src/atlas.html', import.meta.url), 'utf8');
const cap = Number(source.match(/const maxZoom=([^;]+);/)[1]);
const formula = source.match(/const span=([^;]+);/)[1];
assert.equal(cap, 1, 'Map zoom must stay at 1×');
for (const script of source.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
const reports = [];
for (const [faction, code] of [['horde', 'H'], ['alliance', 'A']]) {
  const data = JSON.parse(await readFile(new URL(`../src/data/${faction}.json`, import.meta.url)));
  const zones = new Map(data.zones.map(z => [z.slug, z]));
  assert.deepEqual(data.levels.map(l => l.level), Array.from({ length: 60 }, (_, i) => i + 1));
  let views = 0, groundTravel = 0, skinningOnly = 0;
  for (const level of data.levels) {
    assert.ok(level.options.length, `${faction} level ${level.level} needs a map`);
    let previous = [-1, -1];
    for (const option of level.options) {
      views++;
      assert.ok(zones.has(option.zone), 'Unknown zone');
      assert.notEqual(zones.get(option.zone).faction, faction === 'horde' ? 'Alliance' : 'Horde');
      assert.ok(option.mobs.length >= 5 && option.species.length > 0, 'Missing target cluster');
      assert.ok(option.min >= Math.max(1, level.level - 2) && option.max <= Math.min(60, level.level + 2), 'Target levels outside ±2');
      const ranking = [Number(option.skinningOnly), option.flight?.distance ?? Infinity];
      assert.ok(ranking[0] > previous[0] || (ranking[0] === previous[0] && ranking[1] >= previous[1]), 'Incorrect flight proximity order');
      previous = ranking;
      if (option.flight) {
        assert.ok(option.flight.friendly.includes(code) && option.flight.inside, 'Wrong faction flight point');
      } else {
        groundTravel++;
        assert.ok(level.level <= 12, 'Unexpected flight-free non-starter map');
      }
      if (option.skinningOnly) {
        skinningOnly++;
        assert.ok(level.level <= 5 && option.nodes.length === 0, 'Unexpected skinning-only map');
        assert.ok(option.mobs.every(m => m[3] === null), 'Skinning-only targets must not claim mining proximity');
      } else {
        assert.ok(option.nodes.length > 0 && option.mobs.every(m => Number.isFinite(m[3]) && m[3] <= 200), 'Mining proximity missing');
      }
      const points = [...option.mobs.map(m => [m[1], m[2]]), ...option.nodes.map(n => [n[1], n[2]]), ...(option.flight ? [[option.flight.x, option.flight.y]] : [])];
      assert.ok(points.every(p => p.every(n => Number.isFinite(n) && n >= 0 && n <= 100)), 'Marker outside map');
      const span = vm.runInNewContext(formula, { maxZoom: cap, xs: points.map(p => p[0]), ys: points.map(p => p[1]) });
      assert.equal(100 / span, 1, 'Unexpected map zoom');
    }
  }
  for (const zone of data.zones) assert.ok((await readFile(new URL(`../src/maps/${zone.slug}.webp`, import.meta.url))).length > 0, 'Missing artwork');
  reports.push({ faction, levels: data.levels.length, zones: data.zones.length, views, groundTravel, skinningOnly, maximumZoom: cap });
}
console.log(JSON.stringify({ status: 'passed', reports }));
