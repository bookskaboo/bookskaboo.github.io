import { modRule } from '../mods/modRules';
import type { MachineNode } from '../domain/types';

// Installation is permanent work on this Drill. progressMs only tracks one Motor.
export const drillProgress = (node: Pick<MachineNode,'miningProgress'>) =>
  Math.min(1,(node.miningProgress ?? 0) / modRule('drillMotors'));
