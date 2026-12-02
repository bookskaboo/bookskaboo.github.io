import { afterEach, describe, expect, it } from 'vitest';
import { RECIPES, RECIPE_GROUPS } from '../content/recipes';
import { NODE_DEFINITIONS } from '../content/nodes';
import type { MachineNode, NodeKind } from '../domain/types';
import { activateMod } from '../mods/modContent';
import { emptyMod, type GameMod } from '../mods/modTypes';
import { parseSaveFile, serializeSaveFile } from '../persistence/saves';
import { createInitialState, GameEngine } from './engine';
import { takeOutput } from './mixedOutput';

function fixture(kind: NodeKind, recipeId: string, extra: Partial<MachineNode> = {}, mod?: GameMod) {
  const state = createInitialState(301);
  state.isTraining = true;
  const machineUnlock = NODE_DEFINITIONS[kind].unlockResearch;
  if (machineUnlock) state.research.unlocked.push(machineUnlock);
  if (mod) state.mod = mod;
  const recipe = RECIPES[recipeId];
  if (recipe.unlockResearch) state.research.completed.push(recipe.unlockResearch);
  const node: MachineNode = {
    id: 'producer', kind, name: 'Producer', x: 1000, y: 1000, rotation: 0,
    recipeId, input: { ...recipe.inputs }, output: {}, progressMs: 0,
    cycleMs: recipe.cycleMs, constructedAt: 0, constructionMs: 0, ...extra,
  };
  state.sectors[state.activeSectorId].nodes = [node];
  state.sectors[state.activeSectorId].connections = [];
  const engine = new GameEngine(state, { autosave: false });
  return { engine, node: engine.getSector().nodes[0] };
}

function advance(engine: GameEngine, milliseconds: number) {
  for (let remaining = milliseconds; remaining > 0; remaining -= 100) engine.tick(Math.min(100, remaining));
}

afterEach(() => activateMod());

describe('recipe payment and output boundaries', () => {
  it('pays a simple recipe on completion and stops at exact output capacity', () => {
    const { engine, node } = fixture('kiln', 'charcoal', { input: { wood: 2 }, output: { charcoal: 4 } });
    advance(engine, RECIPES.charcoal.cycleMs - 1);
    expect(node.input.wood).toBe(2);
    expect(node.output.charcoal).toBe(4);
    expect(node.batch).toBeUndefined();
    engine.tick(1);
    expect(node.input.wood).toBe(1);
    expect(node.output.charcoal).toBe(5);
    expect(engine.getState().produced?.charcoal).toBe(1);
    advance(engine, RECIPES.charcoal.cycleMs);
    expect(node.input.wood).toBe(1);
    expect(node.output.charcoal).toBe(5);
    expect(node.progressMs).toBe(0);
  });

  it('pays an advanced batch once and resumes its remaining time through a real save-file round trip', () => {
    const { engine, node } = fixture('hydroProcessor', 'coolant');
    engine.tick(100);
    expect(node.input).toEqual({ water: 0, 'iron-plate': 0 });
    expect(node.batch).toEqual({ recipeId: 'coolant', outputs: { coolant: 2 } });
    const restored = new GameEngine(parseSaveFile(serializeSaveFile(engine.getState())).state, { autosave: false });
    const loaded = restored.getSector().nodes[0];
    advance(restored, RECIPES.coolant.cycleMs - 101);
    expect(loaded.output).toEqual({});
    restored.tick(1);
    expect(loaded.output).toEqual({ coolant: 2 });
    expect(loaded.input).toEqual({ water: 0, 'iron-plate': 0 });
    expect(loaded.batch).toBeUndefined();
    expect(restored.getState().produced?.coolant).toBe(2);
  });

  it('reserves maximum chance output before payment and retains the resolved roll through reload', () => {
    const mod = emptyMod();
    mod.recipes.charcoal = { chanceOutputs: [{ item: 'slag', amount: 2, probability: 0.5 }] };
    const { engine, node } = fixture('kiln', 'charcoal', { output: { charcoal: 3 } }, mod);
    const randomBefore = engine.getState().randomState;
    engine.tick(100);
    expect(node.input.wood).toBe(1);
    expect(node.batch).toBeUndefined();
    expect(engine.getState().randomState).toBe(randomBefore);
    takeOutput(node, 'charcoal');
    engine.tick(100);
    const paidBatch = structuredClone(node.batch!);
    const randomAfter = engine.getState().randomState;
    expect(node.input.wood).toBe(0);
    expect(paidBatch.recipeId).toBe('charcoal');
    expect(randomAfter).not.toBe(randomBefore);
    const restored = new GameEngine(parseSaveFile(serializeSaveFile(engine.getState())).state, { autosave: false });
    advance(restored, RECIPES.charcoal.cycleMs - 100);
    const loaded = restored.getSector().nodes[0];
    expect(loaded.output.charcoal).toBe(3);
    expect(loaded.output.slag ?? 0).toBe(paidBatch.outputs.slag ?? 0);
    expect(restored.getState().randomState).toBe(randomAfter);
    expect(loaded.batch).toBeUndefined();
  });

  it('drains an oversized Doubler batch in order without consuming another ingredient bill', () => {
    const recipe = RECIPES['efficient-hydro-piston'];
    const { engine, node } = fixture('advancedAssembler', recipe.id, { landmark: 'doubler' });
    advance(engine, recipe.cycleMs);
    expect(node.outputQueue).toHaveLength(5);
    expect(node.batch?.finished).toBe(true);
    expect(node.batch?.outputs).toEqual({ 'hydraulic-actuator': 0, 'spent-flux': 1, 'metallic-fines': 2 });
    for (const item of [...node.outputQueue!]) takeOutput(node, item);
    engine.tick(100);
    expect(node.outputQueue).toEqual(['spent-flux', 'metallic-fines', 'metallic-fines']);
    expect(node.batch).toBeUndefined();
    expect(Object.values(node.input).every(count => count === 0)).toBe(true);
    expect(engine.getState().produced?.['hydraulic-actuator']).toBe(2);
    expect(engine.getState().produced?.['spent-flux']).toBe(4);
    expect(engine.getState().produced?.['metallic-fines']).toBe(2);
  });

  it('restores a paid batch with Undo without paying again or duplicating production totals', () => {
    const { engine, node } = fixture('hydroProcessor', 'coolant');
    engine.tick(100);
    engine.cycleNodeInputOrder(node.id);
    expect(node.inputPortOrder).toBeDefined();
    advance(engine, RECIPES.coolant.cycleMs - 100);
    expect(node.output.coolant).toBe(2);
    engine.undo();
    const restored = engine.getSector().nodes[0];
    expect(restored.batch?.recipeId).toBe('coolant');
    expect(restored.input).toEqual({ water: 0, 'iron-plate': 0 });
    expect(restored.output).toEqual({});
    expect(engine.getState().produced?.coolant ?? 0).toBe(0);
    advance(engine, RECIPES.coolant.cycleMs - 100);
    expect(restored.output.coolant).toBe(2);
    expect(engine.getState().produced?.coolant).toBe(2);
  });

  it('keeps Reclaimer water exemption and quarter-time work local to that machine', () => {
    const recipeId = RECIPE_GROUPS.recycler.find(id => RECIPES[id].inputs.brick)!;
    const { engine, node } = fixture('recycler', recipeId, { landmark: 'reclaimer', input: { brick: 1 } });
    advance(engine, RECIPES[recipeId].cycleMs / 4 - 1);
    expect(node.output).toEqual({});
    engine.tick(1);
    expect(node.output).toEqual({ stone: 1 });
    expect(node.input).toEqual({ brick: 0 });
    expect(RECIPES[recipeId].inputs.water).toBe(1);
  });
});
