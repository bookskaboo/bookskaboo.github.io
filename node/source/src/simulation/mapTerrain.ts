import type { GameState, MachineNode } from '../domain/types';
import { TERRAINS, fixedTerrainSites, terrainCoordinate, terrainCounts, terrainWorld, type Terrain } from '../domain/mapTerrain';
import { seededCornerOrder } from '../content/endgame';
import { worldGridSize } from '../domain/worldGrid';
import { modNode, modRule } from '../mods/modRules';
import type { ModRules } from '../mods/modTypes';
import { BASE_MOD_RULES } from '../mods/modRules';

export function terrainQuotas(size: number, rules?: ModRules, seed = 0, order = seededCornerOrder(seed)) {
  if (!rules || !TERRAINS.some(terrain => rules[`${terrain}Weight`] !== undefined)) return terrainCounts(size);
  const settings = { ...BASE_MOD_RULES, ...rules };
  if (TERRAINS.every(terrain => settings[`${terrain}Weight`] === 1)) return terrainCounts(size);
  const counts = Object.fromEntries(TERRAINS.map(terrain => [terrain, fixedTerrainSites(seed, size, true, order).filter(site => site.terrain === terrain).length])) as Record<Terrain, number>;
  const remaining = size * size - Object.values(counts).reduce((sum, n) => sum + n, 0);
  const weight = TERRAINS.reduce((sum, terrain) => sum + settings[`${terrain}Weight`], 0);
  const shares = TERRAINS.map(terrain => remaining * settings[`${terrain}Weight`] / weight);
  TERRAINS.forEach((terrain, index) => { counts[terrain] += Math.floor(shares[index]); });
  const remainder = size * size - Object.values(counts).reduce((sum, n) => sum + n, 0);
  TERRAINS.map((terrain, index) => ({ terrain, fraction: shares[index] % 1 })).sort((a, b) => b.fraction - a.fraction).slice(0, remainder).forEach(({ terrain }) => counts[terrain]++);
  return counts;
}

export function generateMapTerrains(seed: number, size = 11, order = seededCornerOrder(seed), rules?: ModRules): Record<string, Terrain> {
  return Object.fromEntries(terrainWorld(seed, size, rules?.quadrantWeight ?? 1.5, true, order, terrainQuotas(size, rules, seed, order)).map((terrain, index) => {
    const { x, y } = terrainCoordinate(index, size);
    return [`${x},${y}`, terrain];
  }));
}
export function mapTerrain(state: GameState, id: string): Terrain | undefined {
  return state.mapTerrainVersion === 1 ? state.mapTerrains?.[id] : undefined;
}
/** Information is revealed on first visit, independently of purchase or developer surveys. */
export function revealedMapTerrain(state: GameState, id: string) {
  return id === state.activeSectorId || state.sectors[id]?.visited ? mapTerrain(state, id) : undefined;
}
export function forestTerrainRate(state: GameState, id: string) {
  const terrain = mapTerrain(state, id);
  return terrain ? modRule(`${terrain}Regen`) : 1;
}
/** Called exactly once on newly generated reserves, after mod baseline capacities. */
export function applyMapTerrain(nodes: MachineNode[], terrain?: Terrain): MachineNode[] {
  if (!terrain) return nodes;
  const isForest = (node: MachineNode) => node.kind === 'forest' || modNode(node.kind)?.template === 'forest';
  return nodes.filter(node => modRule(`${terrain}Forest`) !== 0 || !isForest(node)).map(node => {
    if (node.infiniteResource || node.kind === 'lake' || node.resourceCapacity === undefined) return node;
    const forest = isForest(node);
    if (!forest && !['stone', 'copper', 'iron', 'mythril'].includes(node.resourceItem ?? '')) return node;
    const factor = forest ? modRule(`${terrain}Forest`) : modRule(`${terrain}Mineral`);
    return { ...node, resourceCapacity: Math.round(node.resourceCapacity * factor),
      resourceRemaining: Math.round((node.resourceRemaining ?? node.resourceCapacity) * factor) };
  });
}
/** Never opt a legacy save in or rebuild an opted-in layout on load. */
export function normalizeMapTerrains(state: GameState) {
  if (state.mapTerrainVersion === undefined || state.mapTerrainVersion === 0) {
    state.mapTerrainVersion = 0;
    delete state.mapTerrains;
    return;
  }
  const size = worldGridSize(state), value = state.mapTerrains;
  if (state.mapTerrainVersion !== 1 || !value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== size * size) throw Error('Invalid saved map terrain layout.');
  for (let i = 0; i < size * size; i++) {
    const { x, y } = terrainCoordinate(i, size);
    if (!TERRAINS.includes(value[`${x},${y}`])) throw Error('Invalid saved map terrain layout.');
  }
  const expected = terrainQuotas(size, state.modLayoutSettings, state.seed, state.endgame?.cornerOrder);
  for (const terrain of TERRAINS) if (Object.values(value).filter(t => t === terrain).length !== expected[terrain]) throw Error('Invalid saved terrain totals.');
  for (const site of fixedTerrainSites(state.seed,size,true,state.endgame?.cornerOrder)) {
    if (value[`${site.x},${site.y}`] !== site.terrain) throw Error('Invalid saved fixed terrain site.');
  }
}
