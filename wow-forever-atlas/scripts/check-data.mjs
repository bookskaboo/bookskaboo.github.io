import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile(new URL('../src/atlas.html', import.meta.url), 'utf8');
const cap = Number(source.match(/const maxZoom=([^;]+);/)[1]);
const formula = source.match(/const span=([^;]+);/)[1];
assert.equal(cap, 1, 'Map zoom must stay at 1×');
for (const script of source.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
const reports = [];
for (const key of ['horde', 'alliance', 'cloth-horde', 'cloth-alliance', 'clusters-horde', 'clusters-alliance']) {
  const data = JSON.parse(await readFile(new URL(`../src/data/${key}.json`, import.meta.url)));
  const { faction } = data, code = faction === 'horde' ? 'H' : 'A', isCombined = data.mode === 'clusters', isCloth = data.mode === 'cloth' || isCombined;
  const zones = new Map(data.zones.map(z => [z.slug, z]));
  assert.deepEqual(data.levels.map(l => l.level), Array.from({ length: 60 }, (_, i) => i + 1));
  let views = 0, groundTravel = 0, skinningOnly = 0;
  for (const level of data.levels) {
    if (!level.options.length) { assert.ok(isCloth && level.level <= 4 && level.emptyReason, 'Unexpected or unexplained coverage gap'); continue; }
    let previous = null;
    for (const option of level.options) {
      views++;
      assert.ok(zones.has(option.zone), 'Unknown zone');
      assert.notEqual(zones.get(option.zone).faction, faction === 'horde' ? 'Alliance' : 'Horde');
      assert.ok(option.mobs.length >= 5 && option.species.length > 0, 'Missing target cluster');
      assert.ok(option.mobs.some(m => m[1] === option.center[0] && m[2] === option.center[1]), 'Farming-area marker must anchor a selected target');
      assert.ok(option.min >= Math.max(1, level.level - 1) && option.max <= Math.min(60, level.level + 1), 'Target levels outside ±1');
      assert.ok(option.species.every(s => s[2] >= level.level - 1 && s[3] <= level.level + 1), 'A species exceeds ±1');
      const ranking = isCloth ? [(option.risk.caster + option.risk.unknown) / option.count, option.risk.unknown / option.count, option.risk.nearbyCaster + option.risk.nearbyUnknown, ...(isCombined ? [-Math.min(option.resourceCluster.oreSites, option.resourceCluster.herbSites), -option.resourceCluster.oreSites-option.resourceCluster.herbSites] : []), option.flight?.distance ?? Infinity, -option.score] : [Number(option.skinningOnly), option.flight?.distance ?? Infinity, -option.score];
      if (previous) { const different = ranking.findIndex((v,i) => v !== previous[i]); assert.ok(different === -1 || ranking[different] >= previous[different], 'Incorrect map ranking'); }
      previous = ranking;
      if (option.flight) {
        assert.ok(option.flight.friendly.includes(code) && option.flight.inside, 'Wrong faction flight point');
      } else {
        groundTravel++;
        assert.ok(level.level <= 12, 'Unexpected flight-free non-starter map');
      }
      if (isCloth) {
        if (!isCombined) assert.equal(option.nodes.length, 0, 'Cloth-only maps must not depend on mining');
        const byId = new Map(option.species.map(s => [s[0], s]));
        assert.ok(option.species.every(s => ['melee', 'caster/ranged', 'unknown'].includes(s[4]) && s[5].length > 0 && s[5].every(c => c.chance >= 5 && c.chance <= 100) && s[6].length > 0), 'Missing cloth/combat evidence');
        const counts = { caster: 0, unknown: 0 };
        for (const m of option.mobs) { const style = byId.get(m[0])[4]; if (style === 'caster/ranged') counts.caster++; if (style === 'unknown') counts.unknown++; }
        assert.equal(option.risk.caster, counts.caster); assert.equal(option.risk.unknown, counts.unknown); assert.equal(option.risk.total, option.mobs.length);
        assert.equal(option.risk.nearbyCaster, option.hazards.filter(h => h[3] === 'caster/ranged').length);
        assert.equal(option.risk.nearbyUnknown, option.hazards.filter(h => h[3] === 'unknown').length);
        if (isCombined) {
          const z=zones.get(option.zone), r=option.resourceCluster;
          assert.equal(r.radius,400); assert.equal(r.minimumSites,3);
          const sites=nodes=>new Set(nodes.map(n=>`${n[1]}/${n[2]}`)).size;
          assert.equal(r.oreSites,sites(option.nodes)); assert.equal(r.herbSites,sites(option.herbs));
          assert.ok(r.oreSites>=3&&r.herbSites>=3,'Combined map needs three distinct herb and ore sites');
          for (const n of [...option.nodes,...option.herbs]) {
            const distance=Math.hypot((n[1]-option.center[0])*z.width/100,(n[2]-option.center[1])*z.height/100);
            assert.ok(distance<=400+1e-6,'Gathering site lies outside cluster radius');
            assert.ok(Number.isInteger(n[3])&&n[3]>=1&&n[3]<=300,'Missing gathering skill requirement');
          }
          for (const m of option.mobs) assert.ok(Math.hypot((m[1]-option.center[0])*z.width/100,(m[2]-option.center[1])*z.height/100)<=300+1e-6,'Target outside farming cluster');
        }
      } else if (option.skinningOnly) {
        skinningOnly++;
        assert.ok(level.level <= 5 && option.nodes.length === 0, 'Unexpected skinning-only map');
        assert.ok(option.mobs.every(m => m[3] === null), 'Skinning-only targets must not claim mining proximity');
      } else {
        assert.ok(option.nodes.length > 0 && option.mobs.every(m => Number.isFinite(m[3]) && m[3] <= 200), 'Mining proximity missing');
      }
      const points = [...option.mobs.map(m => [m[1], m[2]]), ...option.nodes.map(n => [n[1], n[2]]), ...(option.herbs || []).map(n=>[n[1],n[2]]), ...(option.hazards || []).map(h => [h[1], h[2]]), ...(option.flight ? [[option.flight.x, option.flight.y]] : [])];
      assert.ok(points.every(p => p.every(n => Number.isFinite(n) && n >= 0 && n <= 100)), 'Marker outside map');
      const span = vm.runInNewContext(formula, { maxZoom: cap, xs: points.map(p => p[0]), ys: points.map(p => p[1]) });
      assert.equal(100 / span, 1, 'Unexpected map zoom');
    }
  }
  for (const zone of data.zones) assert.ok((await readFile(new URL(`../src/maps/${zone.slug}.webp`, import.meta.url))).length > 0, 'Missing artwork');
  reports.push({ page: key, levels: data.levels.length, zones: data.zones.length, views, groundTravel, skinningOnly, emptyLevels: data.levels.filter(l => !l.options.length).map(l => l.level), maximumZoom: cap });
}
console.log(JSON.stringify({ status: 'passed', reports }));
