import { FINAL_ITEMS } from './endgame';
import type { ItemId } from '../domain/types';
import { LATE_ITEM_NAMES, LATE_ITEM_COLORS } from './progression';
import { BOT_STRENGTH, botName, cargoMaterial, SUPPRESSION_BOT, SUPPRESSION_BOT_NAME } from './botAssembly';

export const ITEM_NAMES: Record<ItemId, string> = {
  ...LATE_ITEM_NAMES, ...FINAL_ITEMS,
  ...Object.fromEntries(Object.entries(BOT_STRENGTH).map(([item, ap]) => [item, botName(ap!)])),
  'final-frame': 'Final Frame', 'final-cannon': 'Final Cannon',
  wood: 'Wood', iron: 'Iron', copper: 'Copper', mythril: 'Mythril', stone: 'Stone', water: 'Water',
  brick: 'Brick', charcoal: 'Charcoal', 'iron-plate': 'Iron Plate', 'copper-plate': 'Copper Plate', 'mythril-plate': 'Mythril Plate',
  'iron-gear': 'Iron Gear', 'copper-gear': 'Copper Gear', 'mythril-gear': 'Mythril Gear', 'iron-wire': 'Iron Wire', 'copper-wire': 'Copper Wire', 'mythril-wire': 'Mythril Wire',
  motor: 'Motor', 'circuit-a': 'Circuit A', 'simple-core': 'Simple Core', 'basic-core': 'Basic Core', 'automata-core': 'Automata Core',
  'simple-robot-frame': 'Basic Frame', 'simple-robot-gun': 'Basic Gun', power: 'Power', 'forest-growth': 'Forest Growth',
} as Record<ItemId, string>;

export const ITEM_COLORS: Record<ItemId, number> = {
  ...LATE_ITEM_COLORS, ...Object.fromEntries(Object.keys(FINAL_ITEMS).map((i,n)=>[i,[0xe88963,0xdfb76b,0x8fc9b0,0x9bd879,0xc49bf2,0x8fc8f0,0xffd77d][n]])) as Record<keyof typeof FINAL_ITEMS, number>,
  ...Object.fromEntries(Object.keys(BOT_STRENGTH).map(item => [item, 0xa7df67])),
  'final-frame': 0xffd77d, 'final-cannon': 0xffd77d,
  wood: 0xd29a5a, iron: 0x8296a6, copper: 0xd98a62, mythril: 0x55c97a, stone: 0xa6aaa7, water: 0x55bde8,
  brick: 0x666b70, charcoal: 0x6f7782, 'iron-plate': 0x8296a6, 'copper-plate': 0xdb8f69, 'mythril-plate': 0x62d287,
  'iron-gear': 0x8296a6, 'copper-gear': 0xd69a72, 'mythril-gear': 0x58bd78, 'iron-wire': 0x8296a6, 'copper-wire': 0xe79a70, 'mythril-wire': 0x73dd96,
  motor: 0xd9a54a, 'circuit-a': 0x6fcf9b, 'simple-core': 0xe45757, 'basic-core': 0xff6b00, 'automata-core': 0xf2c94c,
  'simple-robot-frame': 0x7eb0c7, 'simple-robot-gun': 0xd37b6f, 'suppression-bot': 0xa7df67, power: 0xf2d45c, 'forest-growth': 0x82d982,
} as Record<ItemId, number>;

/** Physical materials that can be routed through a Filter. */
export const FILTERABLE_ITEMS: ItemId[] = (Object.keys(ITEM_NAMES) as ItemId[]).filter((item) => item !== 'power' && item !== 'forest-growth');
export const materialTypeName = (item: ItemId) => cargoMaterial(item) === SUPPRESSION_BOT ? SUPPRESSION_BOT_NAME : ITEM_NAMES[item];
export const FLUID_ITEMS = new Set<ItemId>(['water', 'coolant', 'conductive-slurry']);
export const FLUID_SOCKET_ITEMS = new Set<ItemId>(['water', 'coolant']);
export const isFluidItem = (item: ItemId) => FLUID_ITEMS.has(item);

/** CSS representation of the canonical material color. */
export const itemColorCss = (item: ItemId) => `#${ITEM_COLORS[item].toString(16).padStart(6, '0')}`;

/** Source templates stay independent of the active catalog during development reloads. */
export const BASE_ITEM_NAMES = structuredClone(ITEM_NAMES);
export const BASE_ITEM_COLORS = structuredClone(ITEM_COLORS);
