import type { GameState, MachineNode } from '../domain/types';
import { modNode, modRule } from '../mods/modRules';
import { getEfficiencyMultiplier } from './efficiency';
import { hasForestryCapacity } from './machineEfficiency';

/** Q78A: one paid set funds exactly one hundred regeneration units. */
export function simulatePlanter(state: GameState, node: MachineNode, dt: number) {
  node.cycleMs = 250;
  node.capacity = hasForestryCapacity(state.research.completed) ? 20 : 5;
  const capacity = modNode(node.kind)?.capacity ?? node.capacity;
  if ((node.growthCredit ?? 0) <= 0) {
    const inputs = modNode(node.kind)?.planterInputs ?? { wood: 10, 'iron-plate': 1, stone: 1 };
    if (Object.entries(inputs).some(([item, count]) => (node.input[item as keyof typeof node.input] ?? 0) < count!)) return;
    for (const [item, count] of Object.entries(inputs)) node.input[item as keyof typeof node.input]! -= count!;
    node.growthCredit = modRule('planterGrowth');
  }
  const period = 250 * getEfficiencyMultiplier('treePlanter', state.research.completed);
  if ((node.output['forest-growth'] ?? 0) >= capacity) return;
  node.progressMs += dt;
  while (node.progressMs >= period && (node.growthCredit ?? 0) > 0 && (node.output['forest-growth'] ?? 0) < capacity) {
    node.progressMs -= period; node.growthCredit = (node.growthCredit ?? 0) - 1;
    node.output['forest-growth'] = (node.output['forest-growth'] ?? 0) + 1;
  }
}
