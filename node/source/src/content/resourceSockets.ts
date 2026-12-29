import type { MachineNode, ResearchState } from '../domain/types';
import { activeResearch, modNode, modRule } from '../mods/modRules';
import { hasNodeBehavior } from './nodeCapabilities';

export const SOCKET_PROJECTS = ['resourceSockets1', 'resourceSockets2', 'resourceSockets3', 'resourceSocketCapacity'] as const;
export const isSocketProject = (id: string) => SOCKET_PROJECTS.some(key => key === id);
export const socketProjectsEnabled = (research: ResearchState) =>
  research.resourceSocketVersion === 1 && modRule('resourceConnections') > 0;

/** One shared research total, including maps discovered after a purchase. */
export function resourceCapacity(research = activeResearch()) {
  if (!research || !socketProjectsEnabled(research)) return Infinity;
  return SOCKET_PROJECTS.reduce((count, id) => count +
    (research.repeatableCompletions?.[id] ?? Number(research.completed.includes(id))), modRule('resourceConnections'));
}

/** Explicit mod layouts and legacy factories keep their original wiring rules. */
export function resourceSocketLimit(node: MachineNode, research = activeResearch()) {
  if (node.infiniteResource || !hasNodeBehavior(node.kind, 'resource') || !research?.resourceSocketVersion) return;
  const patch = modNode(node.kind);
  if (patch?.customSockets || patch?.multiOutput !== undefined) return;
  return Math.min(resourceCapacity(research), patch?.maxOutputConnections ?? Infinity);
}

// Indices 1–3 survive on cables when the player gains the star at index 0.
// Preserve their geometry for obstructions, rewiring, save/load and undo.
export const isResourceStar = (node: MachineNode) => (resourceSocketLimit(node) ?? 0) >= 5;
