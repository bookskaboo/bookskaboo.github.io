import { describe, expect, it } from 'vitest';
import { getResearchCostsForState, getResearchProject } from '../content/research';
import { resourceCapacity, resourceSocketLimit, SOCKET_PROJECTS } from '../content/resourceSockets';
import { getPortAnchor } from '../domain/nodeGeometry';
import { emptyMod } from '../mods/modTypes';
import { exportMod, importMod } from '../mods/modSharing';
import { createTutorialState, tutorialNode } from '../tutorials/tutorialState';
import { resourceConnectionHelp } from '../ui/resourceConnectionHelp';
import { researchCatalog } from '../ui/researchCatalog';
import { statusResearchList } from '../ui/upgrades/researchList';
import { connectionPoints } from '../renderer/cableGeometry';
import { isMultiConnectionPort } from './connectionRules';
import { createInitialState, GameEngine } from './engine';

function fixture(legacy = false) {
  const state = createInitialState(123);
  if (legacy) delete state.research.resourceSocketVersion;
  const sector = state.sectors[state.activeSectorId];
  sector.nodes = [
    tutorialNode('forest', 'reserve', 300, 600, { resourceItem: 'wood', resourceRemaining: 500, resourceCapacity: 500 }),
    tutorialNode('researchCenter', 'lab', 2500, 700),
    ...Array.from({ length: 9 }, (_, i) => tutorialNode('extractor', 'e' + i, 800 + i * 300, 600)),
    tutorialNode('splitter', 's', 600, 400), tutorialNode('joint', 'j', 500, 600),
  ];
  return new GameEngine(state, { autosave: false });
}

describe('finite resource connections', () => {
  it('fills free circles, rejects stealing an occupied port and releases exactly one on disconnect', () => {
    const engine = fixture(), sector = engine.getSector();
    expect(engine.connect('reserve', 'e0')).toBe(true);
    expect(engine.connectPorts('reserve', 0, 'e1', 0)).toBe(false);
    expect(engine.getConnectionFailure('reserve', 0, 'e1', 0)?.title).toBe('Socket in use');
    expect(engine.connect('reserve', 'e1')).toBe(true);
    expect(sector.connections.map(c => c.fromPort)).toEqual([0, 1]);
    expect(engine.connect('reserve', 'e2')).toBe(false);
    expect(engine.getConnectionFailure('reserve', 1, 'e2', 0)?.detail).toContain('2/2');
    expect(engine.connectPorts('reserve', 0, 'e2', 0, sector.connections[0].id)).toBe(true);
    engine.deleteConnection(sector.connections[0].id);
    expect(engine.connect('reserve', 'e3')).toBe(true);
    for (let i = 0; i < 6; i++) engine.tick(1000);
    expect(engine.getState().extracted?.wood).toBe(2);
  });

  it.each([true, false])('rejects forks through a Joint in either build order (source first %s)', first => {
    const engine = fixture();
    if (first) expect(engine.connect('reserve', 'j')).toBe(true);
    expect(engine.connect('j', 's')).toBe(true);
    expect(engine.connect('s', 'e0')).toBe(true);
    expect(engine.connect('s', 'e1')).toBe(!first);
    if (!first) expect(engine.connect('reserve', 'j')).toBe(false);
  });

  it('charges the staged bills, preserves cable geometry at five and grows the same star through paid repeats', () => {
    const engine = fixture(), state = engine.getState(), sector = engine.getSector();
    const [reserve, lab] = sector.nodes;
    const anchors = () => sector.connections.map(c => connectionPoints(c, new Map(sector.nodes.map(n => [n.id, n])), sector.connections)?.start);
    const pay = (id: string, quantity: number, types: number) => {
      const costs = getResearchCostsForState(getResearchProject(id)!, state.research);
      expect(Object.values(costs)).toEqual(Array(types).fill(quantity));
      expect(engine.queueResearch(id)).toBe('added');
      const previous = resourceCapacity(state.research);
      lab.input = { ...costs };
      for (let i = 0; i < 5 * quantity - 1; i++) engine.tick(1000);
      expect(resourceCapacity(state.research)).toBe(previous);
      engine.tick(1000);
      expect(resourceCapacity(state.research)).toBe(previous + 1);
      expect(Object.values(lab.input).every(n => !n)).toBe(true);
    };
    const [three, four, five, repeat] = SOCKET_PROJECTS;
    expect(engine.queueResearch(three)).toBe('unavailable');
    state.research.completed.push('automataCore');
    expect(statusResearchList(state, 'nodes').projects.some(p => p.id === three)).toBe(true);
    pay(three, 5, 2);
    expect(engine.queueResearch(four)).toBe('unavailable');
    state.research.completed.push('complexCore');
    pay(four, 10, 3);
    for (let i = 0; i < 4; i++) expect(engine.connect('reserve', 'e' + i)).toBe(true);
    expect(isMultiConnectionPort(reserve, 'output', 0)).toBe(false);
    const before = anchors();
    expect(new Set(before.map(p => p?.y)).size).toBe(4);
    expect(engine.queueResearch(five)).toBe('unavailable');
    state.research.completed.push('finalCore');
    pay(five, 15, 5);
    expect(isMultiConnectionPort(reserve, 'output', 0)).toBe(true);
    expect(anchors()).toEqual(before);
    expect(resourceConnectionHelp(reserve, state, sector)).toContain('4/5');
    expect(engine.connect('reserve', 'e4')).toBe(true);
    expect(engine.connect('reserve', 'e5')).toBe(false);
    expect(engine.queueResearch(repeat)).toBe('unavailable');
    state.finalCoreProduced = true;
    engine.tick(1000);
    pay(repeat, 1, 7);
    expect(engine.connect('reserve', 'e5')).toBe(true);
    pay(repeat, 2, 7);
    expect(engine.connect('reserve', 'e6')).toBe(true);
    expect(engine.connect('reserve', 'e7')).toBe(false);
    const restored = new GameEngine(JSON.parse(JSON.stringify(state)), { autosave: false });
    expect(resourceSocketLimit(restored.getSector().nodes[0])).toBe(7);
    expect(restored.getSector().connections).toHaveLength(7);
    expect(resourceConnectionHelp(restored.getSector().nodes[0], restored.getState(), restored.getSector())).toContain('7/7');
  });

  it('leaves older factories, infinite minerals and Lakes alone', () => {
    const engine = fixture(true);
    for (let i = 0; i < 8; i++) expect(engine.connect('reserve', 'e' + i)).toBe(true);
    expect(researchCatalog(engine.getState()).projects.some(p => p.id === SOCKET_PROJECTS[0])).toBe(false);
    expect(engine.getSector().connections.every(c => c.fromPort === 0)).toBe(true);
    const normal = fixture();
    const node = normal.getSector().nodes[0];
    expect(resourceSocketLimit({ ...node, kind: 'lake' })).toBeUndefined();
    expect(resourceSocketLimit({ ...node, infiniteResource: true })).toBeUndefined();
    expect(getPortAnchor(node, 'output', 0)).not.toEqual(getPortAnchor(node, 'output', 1));
  });

  it('validates presets, share codes and removal without losing cables or history', () => {
    const engine = fixture(), mod = emptyMod();
    mod.profiles = { connections: { selected: 'mod-test', entries: { 'mod-test': { name: 'Shared', rules: { resourceConnections: 0 } } } } };
    engine.applyMod(importMod(exportMod(mod)));
    expect(resourceSocketLimit(engine.getSector().nodes[0])).toBe(Infinity);
    expect(engine.connect('reserve', 'e0')).toBe(true);
    expect(engine.connect('reserve', 'e1')).toBe(true);
    expect(() => engine.applyMod()).toThrow(/separate sockets/);
    expect(engine.getSector().connections).toHaveLength(2);
    engine.undo();
    expect(engine.getSector().connections).toHaveLength(1);
    engine.applyMod();
    expect(resourceSocketLimit(engine.getSector().nodes[0])).toBe(2);
    expect(() => engine.applyMod({ ...emptyMod(), rules: { resourceConnections: -1 } })).toThrow();
  });

  it('starts both Merger practice boards with separate, occupied Forest sockets', () => {
    for (const board of ['merger', 'merger-insert']) {
      const game = createTutorialState('logistics', board);
      expect(game.sectors[game.activeSectorId].connections.filter(c => c.from === 'tutorial-forest').map(c => c.fromPort)).toEqual([0, 1]);
    }
  });

  it('counts a connected Tri once, preserves growth inputs and permits sharing after extraction', () => {
    const engine = fixture(), sector = engine.getSector();
    const [forest, , tri] = sector.nodes;
    tri.landmark = 'tri';
    tri.resourceItem = 'wood';
    engine.getState().research.completed.push('treePlanter');
    sector.nodes.push(tutorialNode('treePlanter', 'planter', 50, 100));
    expect(engine.connect('planter', 'reserve')).toBe(true);
    expect(engine.connect('reserve', 'e0')).toBe(true);
    expect(engine.connect('reserve', 'e1')).toBe(true);
    expect(engine.connect('reserve', 'e2')).toBe(false);
    expect(resourceConnectionHelp(forest, engine.getState(), sector)).toContain('2/2');
    expect(engine.connect('e1', 's')).toBe(true);
    for (const id of ['a', 'b']) {
      sector.nodes.push(tutorialNode('kiln', id, 1400, id === 'a' ? 300 : 900, { recipeId: 'charcoal' }));
      expect(engine.connect('s', id)).toBe(true);
    }
  });

  it('respects mod starting capacity, prices and rank cap without granting extra slots on reload', () => {
    const engine = fixture(), mod = emptyMod();
    mod.rules.resourceConnections = 3;
    mod.research.resourceSocketCapacity = { costs: { 'final-core': 2 }, costGrowth: 2, maxRank: 2 };
    engine.applyMod(importMod(exportMod(mod)));
    const state = engine.getState();
    expect(resourceCapacity(state.research)).toBe(3);
    state.research.completed.push(...SOCKET_PROJECTS.slice(0, 3), 'finalCoreProduction');
    state.finalCoreProduced = true;
    const lab = engine.getSector().nodes[1];
    for (const amount of [2, 4]) {
      expect(engine.queueResearch('resourceSocketCapacity')).toBe('added');
      lab.input = { 'final-core': amount };
      for (let tick = 0; tick < amount * 5; tick++) engine.tick(1000);
      expect(lab.input['final-core'] ?? 0).toBe(0);
    }
    expect(engine.queueResearch('resourceSocketCapacity')).toBe('unavailable');
    expect(resourceCapacity(state.research)).toBe(8);
    const restored = new GameEngine(state, { autosave: false });
    expect(resourceCapacity(restored.getState().research)).toBe(8);
    expect(() => restored.applyMod({ ...emptyMod(), research: { resourceSockets1: { repeatable: true } } })).toThrow(/Only Resource/);
  });
});
