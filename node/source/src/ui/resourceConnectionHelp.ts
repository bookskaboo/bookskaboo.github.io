import { atResearchCap } from '../content/endgame';
import { getResearchProject, getResearchCostsForState } from '../content/research';
import { ITEM_NAMES } from '../content/items';
import { resourceCapacity, resourceSocketLimit, SOCKET_PROJECTS } from '../content/resourceSockets';
import { modNode } from '../mods/modRules';
import type { GameState, MachineNode, SectorState } from '../domain/types';

export function resourceConnectionHelp(node: MachineNode, game: GameState, sector: SectorState) {
  const capacity = resourceSocketLimit(node, game.research);
  if (capacity === undefined) return;
  const used = sector.connections.filter(c => c.from === node.id).length;
  if (capacity === Infinity) return `Unlimited star · ${used} connected.`;
  const next = SOCKET_PROJECTS.map(getResearchProject).find(project => project &&
    (project.repeatable || !game.research.completed.includes(project.id)) && !atResearchCap(project, game.research));
  const remaining = capacity - used;
  const action = remaining > 0 ? `${remaining} free. One route per Extractor.` : 'Full. Split after extraction or find another reserve.';
  const cost = next?.repeatable && game.research.completed.includes('finalCoreProduction')
    ? getResearchCostsForState(next, game.research)['final-core'] : undefined;
  const price = cost ? ` (includes ${cost} × ${ITEM_NAMES['final-core']})` : '';
  const capped = resourceCapacity(game.research) >= (modNode(node.kind)?.maxOutputConnections ?? Infinity);
  const upgrade = next && !game.isTraining && !capped ? ` Next: ${next.name}${price}.` : '';
  return `${used}/${capacity} connections · ${action}${upgrade}`;
}
