import type { GameState } from './types';

/** Activation generates terrain. Only visiting it reveals a camp. */
export function hasEncounteredCamp(game: GameState) {
  return Boolean(game.encounters?.includes('monster-camp') ||
    Object.values(game.sectors).some(sector => sector.unlocked && sector.visited &&
      sector.nodes.some(node => node.kind === 'monster-camp')));
}
