import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const original = await import('./original-bundle/engine.mjs');
const candidate = await import('./candidate-bundle/engine.mjs');
const originalNow = Date.now;
const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
let nextId = 0;
Date.now = () => 1806940800000;
Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => `comparison-${nextId++}` } });
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const completed = original.RESEARCH_PROJECTS.map(project => project.id).filter(id => !/[1-7]$/.test(id));
const cases = [];

function run(api, scenario) {
  nextId = 0;
  api.activateMod();
  const state = api.createInitialState(301);
  state.isTraining = true;
  state.research.completed = [...completed];
  state.research.unlocked = api.RESEARCH_PROJECTS.map(project => project.id);
  const recipe = api.RECIPES[scenario.recipeId];
  const node = {
    id: 'subject', kind: scenario.kind, name: 'Subject', x: 1000, y: 1000, rotation: 0,
    recipeId: recipe.id, input: Object.fromEntries(Object.entries(recipe.inputs).map(([item, count]) => [item, count * 2])),
    output: {}, progressMs: 0, cycleMs: recipe.cycleMs, constructedAt: 0, constructionMs: 0,
    ...(scenario.landmark ? { landmark: scenario.landmark } : {}),
  };
  if (scenario.mode === 'missing-input') {
    const ingredient = Object.keys(node.input)[0];
    if (ingredient) node.input[ingredient] = 0;
  }
  if (scenario.mode === 'blocked') node.output = { wood: 100 };
  if (scenario.landmark === 'reclaimer') delete node.input.water;
  if (scenario.mode === 'chance') {
    state.mod = api.emptyMod();
    state.mod.recipes.charcoal = { chanceOutputs: [{ item: 'slag', amount: 2, probability: 0.5 }] };
    if (scenario.blocked) node.output = { charcoal: 3 };
  }
  if (scenario.mode === 'mod-capacity') {
    state.mod = api.emptyMod();
    state.mod.nodes[scenario.kind] = { capacity: 2, cycleMultiplier: 0.5 };
  }
  state.sectors[state.activeSectorId].nodes = [node];
  state.sectors[state.activeSectorId].connections = [];
  const engine = new api.GameEngine(state, { autosave: false });
  const states = [digest(engine.getState())];
  const publications = [];
  engine.subscribe(() => publications.push(digest(engine.getState())));
  const capture = () => states.push(digest(engine.getState()));
  const tick = elapsed => { engine.tick(elapsed); capture(); };
  tick(1);
  tick(99);
  if (scenario.mode === 'lifecycle' || scenario.mode === 'chance') {
    // Hand-placed landmarks intentionally lack a valid generated-world allocation.
    // Compare engine replacement for those; use file normalization for valid fixtures.
    const snapshot = JSON.parse(JSON.stringify(engine.getState()));
    const saved = scenario.landmark ? snapshot : api.normalizeLegacy(snapshot);
    assert.ok(saved, `Synthetic snapshot must normalize: ${JSON.stringify(scenario)}`);
    engine.replaceState(saved);
    capture();
    engine.cycleNodeInputOrder('subject');
    capture();
  }
  // Ordinary simulation steps, synthetic supplied factories; not a balance run.
  for (let remaining = Math.min(recipe.cycleMs * 2 + 1000, 150000); remaining > 0; remaining -= 1000) tick(Math.min(1000, remaining));
  if (scenario.mode === 'lifecycle') {
    engine.undo();
    capture();
    tick(1000);
  }
  if (scenario.landmark === 'doubler') {
    const live = engine.getSector().nodes[0];
    live.output = {};
    live.outputQueue = [];
    tick(1);
    tick(1000);
  }
  return { states, publications, final: engine.getState() };
}

try {
  const families = ['kiln', 'smelter', 'refiner', 'assembler', 'advancedAssembler', 'hydroProcessor', 'separationFurnace', 'recycler', 'botPlant'];
  const scenarios = families.flatMap(kind => (original.RECIPE_GROUPS[kind] ?? []).flatMap(recipeId =>
    ['supplied', 'missing-input', 'blocked'].map(mode => ({ kind, recipeId, mode }))));
  for (const kind of ['refiner', 'assembler', 'advancedAssembler']) {
    for (const recipeId of original.RECIPE_GROUPS[kind]) scenarios.push({ kind, recipeId, mode: 'supplied', landmark: 'doubler' });
  }
  scenarios.push(
    { kind: 'hydroProcessor', recipeId: 'coolant', mode: 'lifecycle' },
    { kind: 'advancedAssembler', recipeId: 'efficient-hydro-piston', mode: 'lifecycle', landmark: 'doubler' },
    { kind: 'recycler', recipeId: original.RECIPE_GROUPS.recycler.find(id => original.RECIPES[id].inputs.brick), mode: 'lifecycle', landmark: 'reclaimer' },
    { kind: 'kiln', recipeId: 'charcoal', mode: 'chance', blocked: false },
    { kind: 'kiln', recipeId: 'charcoal', mode: 'chance', blocked: true },
    { kind: 'kiln', recipeId: 'charcoal', mode: 'mod-capacity' },
    { kind: 'hydroProcessor', recipeId: 'coolant', mode: 'mod-capacity' },
  );
  for (const scenario of scenarios) {
    const before = run(original, scenario);
    const after = run(candidate, scenario);
    assert.deepEqual(after, before, `Production behavior changed: ${JSON.stringify(scenario)}`);
    cases.push({ ...scenario, statesCompared: after.states.length, publicationsCompared: after.publications.length });
  }
  const report = {
    allMatch: true,
    originalBundleSha256: createHash('sha256').update(await readFile(new URL('original-bundle/engine.mjs', import.meta.url))).digest('hex'),
    candidateBundleSha256: createHash('sha256').update(await readFile(new URL('candidate-bundle/engine.mjs', import.meta.url))).digest('hex'),
    sourceSha256: Object.fromEntries(await Promise.all(['engine.ts', 'progression.ts', 'recipeProduction.ts', 'recipeProduction.test.ts'].map(async file => [file,
      createHash('sha256').update(await readFile(new URL(`../../src/simulation/${file}`, import.meta.url))).digest('hex')]))),
    scenarios: cases.length,
    statesCompared: cases.reduce((total, entry) => total + entry.statesCompared, 0),
    publicationsCompared: cases.reduce((total, entry) => total + entry.publicationsCompared, 0),
    scope: 'Full GameEngine states after initialization, every tick and selected lifecycle commands; all publications; frozen original versus current candidate. Synthetic stocked factories, fixed clock/IDs, no campaign or performance claim. Includes catalog groups, blocked/starved work, Doubler recipes, Reclaimer, chance rolls and mod capacity/timing.',
    cases,
  };
  await writeFile(new URL('comparison.json', import.meta.url), JSON.stringify(report, null, 2));
  console.log(`${report.scenarios} scenarios match: ${report.statesCompared} states and ${report.publicationsCompared} publications.`);
} finally {
  Date.now = originalNow;
  if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
  else delete globalThis.crypto;
}
