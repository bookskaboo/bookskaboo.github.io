import type { ItemId, NodeKind } from '../domain/types';
import { BASE_MOD_CONTENT as BASE } from '../mods/modContent';
import type { GameMod } from '../mods/modTypes';
import { EXTRA_MOD_SETTINGS } from '../mods/modSettings';

const FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(EXTRA_MOD_SETTINGS).map(([key, field]) => [key, field.label])),
  art: 'Artwork', fluid: 'Fluid material', waste: 'Waste material', attackPower: 'Attack power per stored Bot',
  transferPayload: 'Cable shipment payload override',
  dispatchMs: 'Shipment dispatch interval override (ms)', cablePayload: 'Outgoing ordinary cable payload', planterInputs: 'Growth ingredients',
  category: 'Category', trigger: 'Completion condition', maxRank: 'Maximum completed ranks', efficiencyMultiplier: 'Machine efficiency multiplier', effects: 'Completed research effects', node: 'Node type',
  name: 'Name', description: 'Description', color: 'Resource color', icon: 'Icon', accentCss: 'Node color',
  template: 'Node template', input: 'Input sockets', output: 'Output sockets', unlockResearch: 'Unlock research',
  worldChance: 'Template replacement chance', worldSpawn: 'Spawning & placement', resourceItem: 'Reserve material',
  constructionMs: 'Construction time (ms)', cycleMultiplier: 'Processing time multiplier', capacity: 'Output / vehicle capacity',
  inputCapacity: 'Input buffer capacity', multiInput: 'Multiple cables per input', multiOutput: 'Multiple cables per output',
  customSockets: 'Use explicit sockets', maxInputConnections: 'Maximum incoming cables', maxOutputConnections: 'Maximum outgoing cables',
  resourceCapacity: 'New natural reserve capacity', obstructionScale: 'Footprint size multiplier', worldObstacle: 'Blocks cables',
  recipeIds: 'Available recipes', inputs: 'Ingredients', outputs: 'Products', cycleMs: 'Recipe cycle time (ms)',
  chanceOutputs: 'Chance products', recovery: 'Recovery recipe', unlock: 'Unlock description', costs: 'Research costs',
  prerequisite: 'Primary prerequisite', prerequisites: 'Additional prerequisites', costGrowth: 'Repeatable cost multiplier', repeatable: 'Repeatable project',
  cableTravelMs: 'Cable travel time (ms)', cableLaunchMs: 'Cable dispatch interval (ms)', roadTransferMs: 'Road dispatch interval (ms)',
  constructionMultiplier: 'Global construction time multiplier', forestRegenMs: 'Forest regeneration interval (ms)',
  worldGridSize: 'World map size', mapResourceMultiplier: 'New map resource reserve multiplier',
  mapWidthMultiplier: 'Map width multiplier', mapHeightMultiplier: 'Map height multiplier',
  mode: 'Spawn behavior', minTier: 'Minimum map tier', maxTier: 'Maximum map tier', chance: 'Spawn chance', count: 'Count per map', region: 'Playfield region',
};

export const modChangeCount = (mod: GameMod) =>
  Object.keys(mod.resources).length + Object.keys(mod.nodes).length + Object.keys(mod.recipes).length + Object.keys(mod.research).length + Object.keys(mod.rules).length +
  Object.values(mod.profiles ?? {}).reduce((sum, group) => sum + Object.keys(group.entries).length, 0);

/** Resolve against the draft and frozen base, never another factory's active catalog. */
export function modReviewRows(mod: GameMod) {
  const item = (id: string) => mod.resources[id as ItemId]?.name || BASE.names[id as ItemId] || id;
  const node = (id: string) => mod.nodes[id as NodeKind]?.name || BASE.nodes[id as NodeKind]?.name || id;
  const recipe = (id: string) => mod.recipes[id]?.name || BASE.recipes[id]?.name || id;
  const research = (id: string) => mod.research[id]?.name || BASE.research.find(project => project.id === id)?.name || id;
  const label = (field: string) => FIELD_LABELS[field] ?? field;
  const display = (field: string, value: unknown): string => {
    if (typeof value === 'boolean') return value ? 'On' : 'Off';
    if (value === '') return 'None';
    if (field === 'worldGridSize') return `${value}×${value}`;
    if ((field === 'chance' || field === 'worldChance') && typeof value === 'number') return `${Number((value * 100).toPrecision(12))}%`;
    if (typeof value === 'string') {
      if (['prerequisite', 'prerequisites', 'unlockResearch'].includes(field)) return research(value);
      if (field === 'template') return node(value);
      if (field === 'recipeIds') return recipe(value);
      if (['resourceItem', 'input', 'output', 'art'].includes(field)) return item(value);
      if (field === 'node') return node(value);
      return value;
    }
    if (Array.isArray(value)) {
      if (field === 'chanceOutputs') return value.map(v => `${v.amount} ${item(v.item)} · ${Number((v.probability * 100).toPrecision(12))}%`).join('; ') || 'None';
      return value.map(v => typeof v === 'object' ? display('', v) : display(field, v)).join(', ') || 'None';
    }
    if (value && typeof value === 'object') return Object.entries(value).map(([key, amount]) =>
      ['inputs', 'outputs', 'costs', 'planterInputs'].includes(field) ? `${amount} ${item(key)}` : `${label(key)}: ${display(key, amount)}`).join('; ') || 'None';
    if (value === null) return 'Paid research';
    return String(value);
  };
  const rows: Array<{ key: string; group: string; name: string; id?: string; setting: string; value: string }> = [];
  const sections = { resources: ['Resources', item], nodes: ['Nodes', node], recipes: ['Recipes', recipe], research: ['Research', research] } as const;
  for (const section of ['resources', 'nodes', 'recipes', 'research'] as const) {
    const [group, name] = sections[section];
    for (const [id, fields] of Object.entries(mod[section])) for (const [field, value] of Object.entries(fields))
      rows.push({ key: `${section}:${id}:${field}`, group, name: name(id), id, setting: label(field), value: display(field, value) });
  }
  for (const [field, value] of Object.entries(mod.rules)) rows.push({ key: `rules:${field}`, group: 'Factory defaults', name: 'Factory settings', setting: label(field), value: display(field, value) });
  for (const [category, group] of Object.entries(mod.profiles ?? {})) for (const [id, preset] of Object.entries(group.entries)) {
    const selected = group.selected === id;
    rows.push({ key: `${category}:${id}`, group: category === 'maps' ? 'Map preset' : 'Connection preset', name: preset.name, id,
      setting: selected ? 'Selected preset' : 'Saved preset · inactive',
      value: `${selected ? 'Overrides factory defaults when applied.' : 'Exported with the draft; does not affect the factory.'} ${Object.entries(preset.rules).map(([field, value]) => `${label(field)}: ${display(field, value)}`).join('; ') || 'Inherits factory defaults.'}` });
  }
  return rows;
}

export function ModsReview({ mod }: { mod: GameMod }) {
  const rows = modReviewRows(mod);
  return rows.length ? <div className="mods-review"><table><caption>Declared overrides and saved presets</caption><thead><tr><th scope="col">Entry</th><th scope="col">Setting</th><th scope="col">Declared value</th></tr></thead><tbody>{rows.map(row =>
    <tr key={row.key}><td><small>{row.group}</small>{row.name}{row.id && <code>{row.id}</code>}</td><td>{row.setting}</td><td>{row.value}</td></tr>
  )}</tbody></table></div> : <p className="mods-help">No overrides declared. Applying this package still marks the factory as modded and uses the retained Research screen. Use base-game rules to return to ordinary Upgrades.</p>;
}
