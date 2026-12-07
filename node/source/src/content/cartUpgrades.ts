import type { GameState, MachineNode, NodeKind } from '../domain/types';
import { modNode, modRule } from '../mods/modRules';

export const isCartKind = (kind: NodeKind) => kind === 'woodenChest' || kind === 'chest';
export function cartUpgrade(completed: readonly string[], rank = 0): { name: 'Cart' | 'Truck' | 'Train'; capacity: number } {
  return completed.includes('trains') ? { name: 'Train', capacity: modRule('trainCapacity') + modRule('trainCapacityGain') * rank }
    : completed.includes('trucks') ? { name: 'Truck', capacity: modRule('truckCapacity') } : { name: 'Cart', capacity: modRule('cartCapacity') };
}

/** Upgrade the existing saved nodes and templates without replacing their IDs, stock or wiring. */
export function applyCartUpgrades(state: GameState) {
  const upgrade = cartUpgrade(state.research.completed, state.research.repeatableCompletions?.trainFreightCapacity ?? 0);
  const nodes = [...Object.values(state.sectors).flatMap(sector => sector.nodes), ...(state.factoryTemplates ?? []).flatMap(template => template.nodes)];
  for (const node of nodes) if (isCartKind(node.kind)) {
    const generated = node.name.match(/^(?:Wooden Chest|Chest|Cart|Truck|Train)( \d+)?$/);
    if (generated) node.name = upgrade.name + (generated[1] ?? '');
    node.capacity = upgrade.capacity;
  }
}

export const cartCapacity = (node: MachineNode) => modNode(node.kind)?.capacity ?? node.capacity ?? 20;
export const vehiclePayload = (completed: readonly string[], rank = 0) => completed.includes('trains') ? modRule('trainPayload') + modRule('trainPayloadGain') * rank : completed.includes('trucks') ? modRule('truckPayload') : modRule('cartPayload');
export const vehicleDispatchMs = (completed: readonly string[], road?: MachineNode) => modNode(road?.kind ?? 'road')?.dispatchMs ?? (modRule(completed.includes('trains') ? 'trainDispatchMs' : completed.includes('trucks') ? 'truckDispatchMs' : 'cartDispatchMs') || modRule('roadTransferMs'));
