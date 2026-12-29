import { isSocketProject } from '../content/resourceSockets';
import { useState, type ReactNode } from 'react';
import type { ItemId, NodeKind, PortFamily } from '../domain/types';
import { FINAL_CORE_PRODUCTION, ENDGAME_CAPS } from '../content/endgame';
import { BASE_MOD_CONTENT as BASE } from '../mods/modContent';
import { entriesFor, entryBase, entrySection, type EntryCategory, type ModOption } from '../mods/modCatalog';
import { isCustomContentId, supportsWorldSpawn, WORLD_SPAWN_MAX_COUNT, WORLD_SPAWN_MAX_TIER, WORLD_SPAWN_REGIONS, type GameMod, type ModWorldSpawn } from '../mods/modTypes';
import { SOCKET_FAMILIES } from '../mods/modValidation';
import { BASE_BOT_STRENGTH } from '../content/botAssembly';
import { MACHINE_EFFICIENCY, efficiencyFactors } from '../content/machineEfficiency';

export type UpdateDraft = (edit: (mod: GameMod) => void) => void;

export function Field({ label, hint, reset, children }: { label: string; hint?: string; reset?: () => void; children: ReactNode }) {
  return <div className="mods-field"><div className="mods-field-title"><span>{label}</span>{reset && <button type="button" aria-label={`Reset ${label}`} onClick={reset}>Reset</button>}</div><label aria-label={label}><span className="mods-sr-only">{label}</span>{children}</label>{hint && <small>{hint}</small>}</div>;
}
export function Numeric({ label, hint, value, base, min = 0, max = 1000000, step = 1, resettable = true, onChange }: { label: string; hint?: string; value?: number; base: number; min?: number; max?: number; step?: number | 'any'; resettable?: boolean; onChange(value?: number): void }) {
  return <Field label={label} hint={`${hint ?? ''} ${resettable ? 'Base' : 'Default'}: ${base}.`} reset={resettable && value !== undefined ? () => onChange(undefined) : undefined}><input type="number" min={min} max={max} step={step} value={value ?? ''} placeholder={String(base)} onChange={e => onChange(e.target.value === '' ? undefined : Number(e.target.value))} /></Field>;
}
export function Select({ value, options, onChange, emptyLabel, label }: { value: string; options: ReadonlyArray<readonly string[]>; onChange(value: string): void; emptyLabel?: string; label?: string }) {
  const retained = value && !options.some(([id]) => id === value);
  return <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
    {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
    {retained && <option value={value}>{BASE.names[value as ItemId] ?? value}</option>}
    {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
  </select>;
}
function BagEditor({ label, value, options, onChange, reset }: { label: string; options: ModOption[]; value: Partial<Record<ItemId, number>>; onChange(value: Partial<Record<ItemId, number>>): void; reset?: () => void }) {
  const unused = options.filter(([id]) => !Object.hasOwn(value, id));
  return <fieldset className="mods-bag"><legend>{label}</legend>{reset && <button type="button" onClick={reset}>Reset {label.toLowerCase()}</button>}{Object.entries(value).map(([id, count]) => <div className="mods-bag-row" key={id}><Select label={`${label}: item ${Object.keys(value).indexOf(id) + 1}`} value={id} options={options.filter(([item]) => item === id || !Object.hasOwn(value, item))} onChange={item => { const next = { ...value }; delete next[id as ItemId]; next[item as ItemId] = count; onChange(next); }} /><input aria-label={`${label}: ${options.find(([item]) => item === id)?.[1] ?? id} amount`} type="number" min={1} max={1000000} step={1} value={count} onChange={e => onChange({ ...value, [id]: Number(e.target.value) })} /><button aria-label={`Remove ${options.find(([item]) => item === id)?.[1] ?? id} from ${label}`} onClick={() => { const next = { ...value }; delete next[id as ItemId]; onChange(next); }}>×</button></div>)}<button disabled={!unused.length} onClick={() => onChange({ ...value, [unused[0]?.[0]]: 1 })}>+ Add item</button></fieldset>;
}
function PortEditor({ label, value, options, onChange, reset }: { label: string; options: ModOption[]; value: PortFamily[]; onChange(value: PortFamily[]): void; reset?: () => void }) {
  return <fieldset className="mods-bag"><legend>{label} · {value.length} sockets</legend>{reset && <button onClick={reset}>Reset {label.toLowerCase()}</button>}{value.map((family, index) => <div className="mods-bag-row mods-port-row" key={index}><span>{index + 1}</span><Select label={`${label} socket ${index + 1} type`} value={family} options={options} onChange={type => onChange(value.map((current, i) => i === index ? type as PortFamily : current))} /><button aria-label={`Remove ${label} socket ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>×</button></div>)}<button disabled={value.length >= 16} onClick={() => onChange([...value, 'ANY'])}>+ Add socket</button></fieldset>;
}

export function EntryEditor({ category, id, draft, update, onRemove }: { category: EntryCategory; id: string; draft: GameMod; update: UpdateDraft; onRemove?: () => void }) {
  const section = entrySection(category);
  const custom = isCustomContentId(id);
  const node = section === 'nodes' ? draft.nodes[id as NodeKind] : undefined;
  const template = node?.template ?? id as NodeKind;
  const capabilities = BASE.capabilities[template];
  const itemOptions = entriesFor('resources', draft);
  const researchOptions = entriesFor('research', draft).filter(([key]) => key !== id);
  researchOptions.push([FINAL_CORE_PRODUCTION, 'First Final Core produced']);
  const families: ModOption[] = [...SOCKET_FAMILIES.filter(family => family !== 'POWER').map((family): ModOption => [family, `${family.replaceAll('_', ' ')} family`]), ...itemOptions];
  const patch = (draft[section] as Record<string, Record<string, unknown>>)[id] ?? {};
  const machineOptions = [...entriesFor('production', draft), ...entriesFor('logistics', draft)].filter(([key]) => BASE.capabilities[draft.nodes[key as NodeKind]?.template ?? key as NodeKind]?.behavior === 'recipe');
  const set = (key: string, value: unknown) => update(mod => {
    const entries = mod[section] as Record<string, Record<string, unknown>>;
    const next = { ...entries[id] };
    if (section === 'nodes' && (key === 'input' || key === 'output') && value !== undefined) next.customSockets = true;
    if (value === undefined) delete next[key];
    else next[key] = value;
    if (Object.keys(next).length) entries[id] = next; else delete entries[id];
  });
  const base = entryBase(category, id, node?.template) as Record<string, unknown>;
  const efficiencyRank = MACHINE_EFFICIENCY.find(definition => new RegExp(`^${definition.family}[2-7]$`).test(id) || definition.family === 'researchCenter' && /^researchCenter[1-7]$/.test(id));
  const required = custom ? ['name', ...(category === 'resources' ? ['color'] : category === 'recipes' ? ['inputs', 'outputs', 'cycleMs'] : category === 'research' ? ['costs'] : [])] : [];
  const reset = (key: string) => Object.hasOwn(patch, key) && !required.includes(key) ? () => set(key, undefined) : undefined;
  const text = (key: string, label: string, multiline = false) => <Field key={key} label={label} hint={key === 'name' || (custom && !base[key]) ? undefined : `Base: ${String(base[key] ?? 'None')}`} reset={reset(key)}>{multiline ? <textarea rows={3} maxLength={2000} value={String(patch[key] ?? base[key] ?? '')} onChange={e => set(key, e.target.value)} /> : <input maxLength={key === 'icon' ? 8 : 80} value={String(patch[key] ?? base[key] ?? '')} onChange={e => set(key, e.target.value)} />}</Field>;
  const numeric = (key: string, label: string, defaultValue: number, hint?: string, min = 0, max = 1000000, step: number | 'any' = 1) => <Numeric key={key} label={label} hint={hint} base={defaultValue} value={patch[key] as number | undefined} min={min} max={max} step={step} resettable={!required.includes(key)} onChange={v => set(key, v ?? (required.includes(key) ? defaultValue : undefined))} />;
  const bool = (key: string, label: string, defaultValue: boolean, hint?: string) => <Field key={key} label={label} hint={hint}><Select value={patch[key] === undefined ? '' : String(patch[key])} emptyLabel={`Base (${defaultValue ? 'on' : 'off'})`} options={[[ 'true', 'On' ], [ 'false', 'Off' ]]} onChange={v => set(key, v === '' ? undefined : v === 'true')} /></Field>;
  const unlock = <Field label="Unlock research" hint="None removes this entry’s catalog requirement. Special progression conditions still apply." reset={patch.unlockResearch !== undefined ? () => set('unlockResearch', undefined) : undefined}><Select value={String(patch.unlockResearch ?? base.unlockResearch ?? '')} options={researchOptions} emptyLabel="None" onChange={v => set('unlockResearch', v)} /></Field>;
  const restore = () => update(mod => { delete (mod[section] as Record<string, unknown>)[id]; });
  const importBase = () => update(mod => {
    const copy: Record<string, unknown> = {};
    const allowed = section === 'resources' ? ['name', 'color'] : section === 'recipes' ? ['name', 'inputs', 'outputs', 'cycleMs', 'unlockResearch', 'chanceOutputs', 'recovery'] : section === 'research' ? ['name', 'description', 'unlock', 'costs', 'prerequisite', 'prerequisites', 'costGrowth', 'repeatable'] : ['name', 'description', 'icon', 'accentCss', 'input', 'output', 'unlockResearch'];
    allowed.forEach(key => { if (base[key] !== undefined) copy[key] = structuredClone(base[key]); });
    (mod[section] as Record<string, unknown>)[id] = copy;
  });
  return <>
    <div className="mods-actions">
      {custom ? <button onClick={onRemove}>Remove custom entry</button> : <>
        <button onClick={importBase}>Import base settings</button>
        <button disabled={!Object.keys(patch).length} onClick={restore}>Remove this entry’s changes</button>
      </>}
    </div>
    <p className="mods-help">{custom ? 'Custom entry. It becomes available when you apply the draft.' : 'Import base settings copies the catalog values into your draft. Reset a field to inherit the installed base value.'}</p>
    {text('name', 'Name')}
    {category === 'resources' ? <><Field label="Resource color" reset={reset('color')}><input type="color" value={String(patch.color ?? base.color)} onChange={e => set('color', e.target.value)} /></Field>
      <Field label="Artwork" hint="Reuse built-in item artwork. Names and stock IDs stay unchanged." reset={reset('art')}><Select value={String(patch.art ?? '')} emptyLabel="Inherit artwork" options={Object.entries(BASE.names)} onChange={value => set('art', value || undefined)} /></Field>
      {bool('fluid', 'Fluid material', ['water', 'coolant', 'conductive-slurry'].includes(id), 'Fluids cannot travel by vehicle or Road. Explicit classification also updates the FLUID socket family; incompatible existing wiring prevents application.')}
      {bool('waste', 'Waste material', ['slag', 'metallic-fines', 'spent-flux', 'glassy-crust'].includes(id), 'Includes this material in WASTE sockets and mixed-output routing.')}
      {numeric('transferPayload', 'Cable shipment payload override', 1, 'Uses ordinary in-flight cable shipments for this material, overriding special batch rates. Source dispatch/travel settings still apply.', 1, 10000)}
      {BASE_BOT_STRENGTH[id as ItemId] !== undefined && numeric('attackPower', 'Attack power per stored Bot', BASE_BOT_STRENGTH[id as ItemId]!, 'Applies to existing and future stock in this AP bucket and its saved aliases.', 1, 100000)}
    </> : category === 'recipes' ? <>
      {numeric('cycleMs', 'Recipe cycle time (ms)', base.cycleMs as number, 'Machine cycle multipliers and efficiency research also apply. Rapid and Reclaimer landmarks keep their fixed timing rules.', 100, 3600000)}{unlock}{bool('recovery', 'Recovery recipe', Boolean(base.recovery), 'Groups this recipe under Waste recovery. Processing speed follows the machine’s upgrades; this setting adds no speed bonus.')}
      <BagEditor options={itemOptions} label="Ingredients" value={(patch.inputs ?? base.inputs) as Partial<Record<ItemId, number>>} onChange={v => set('inputs', v)} reset={reset('inputs')} />
      <BagEditor options={itemOptions} label="Products" value={(patch.outputs ?? base.outputs) as Partial<Record<ItemId, number>>} onChange={v => set('outputs', v)} reset={reset('outputs')} />
      <ChanceEditor options={itemOptions} value={(patch.chanceOutputs ?? base.chanceOutputs ?? []) as Array<{ item: ItemId; amount: number; probability: number }>} onChange={v => set('chanceOutputs', v)} reset={patch.chanceOutputs !== undefined ? () => set('chanceOutputs', undefined) : undefined} />
      <p className="mods-help">An empty Products list makes a disposal recipe; it must consume an ingredient or have a chance product.</p>
      <ListEditor label="Available machines" options={machineOptions} value={machineOptions.filter(([key]) => (draft.nodes[key as NodeKind]?.recipeIds ?? BASE.groups[draft.nodes[key as NodeKind]?.template ?? key] ?? []).includes(id)).map(([key]) => key)} onChange={machines => update(mod => {
        for (const [key] of machineOptions) {
          const kind = key as NodeKind, current = mod.nodes[kind]?.recipeIds ?? BASE.groups[mod.nodes[kind]?.template ?? kind] ?? [];
          if (current.includes(id) !== machines.includes(key)) mod.nodes[kind] = { ...mod.nodes[kind], recipeIds: machines.includes(key) ? [...current, id] : current.filter(recipe => recipe !== id) };
        }
      })} />
      <p className="mods-help">Assign this recipe to machines in a Production node’s “Available recipes” editor. Ingredients and products determine recipe sockets unless the node declares explicit sockets.</p>
    </> : category === 'research' ? <>
      {text('category', 'Category')}
      {text('description', 'Description', true)}{text('unlock', 'Unlock description', true)}
      {base.trigger !== undefined && <p className="mods-help">The base entry is an automatic discovery. Completion condition below can keep, replace or remove its automatic trigger.</p>}
      <BagEditor options={itemOptions} label="Research costs" value={(patch.costs ?? base.costs) as Partial<Record<ItemId, number>>} onChange={v => set('costs', v)} reset={reset('costs')} />
      <Field label="Primary prerequisite" reset={patch.prerequisite !== undefined ? () => set('prerequisite', undefined) : undefined}><Select value={String(patch.prerequisite ?? base.prerequisite ?? '')} options={researchOptions} emptyLabel="None" onChange={v => set('prerequisite', v)} /></Field>
      <ListEditor label="Additional prerequisites" value={(patch.prerequisites ?? base.prerequisites ?? []) as string[]} options={researchOptions} onChange={v => set('prerequisites', v)} reset={patch.prerequisites !== undefined ? () => set('prerequisites', undefined) : undefined} />
      {isSocketProject(id) && <p className="mods-help">Each purchase adds one connection per finite reserve. Starting capacity is in Connections &amp; construction. At five, the outlets share a star. The last project repeats after the first Final Core.</p>}
      {!isSocketProject(id) && bool('repeatable', 'Repeatable project', Boolean(base.repeatable))}{numeric('costGrowth', 'Repeatable cost multiplier', (base.costGrowth as number) ?? 1, '1 = fixed price; 2 = double after each completion. Existing research effects and caps still apply.', 1, 10, 'any')}
      {numeric('maxRank', 'Maximum completed ranks', ENDGAME_CAPS[id] ?? 10000, 'Blank keeps the base cap. Existing earned ranks and payments remain intact.', 1, 10000)}
      {efficiencyRank && numeric('efficiencyMultiplier', 'Machine efficiency multiplier', efficiencyFactors(efficiencyRank.start)[Number(id.match(/\d+$/)![0]) - efficiencyRank.start], 'Replaces this machine efficiency rank’s base cycle-time factor.', .01, 100, 'any')}
      <ResearchExtras id={id} draft={draft} update={update} />
    </> : <>
      {text('description', 'Description', true)}{text('icon', 'Icon')}
      <Field label="Node color" reset={patch.accentCss !== undefined ? () => set('accentCss', undefined) : undefined}><input type="color" value={String(patch.accentCss ?? base.accentCss)} onChange={e => set('accentCss', e.target.value)} /></Field>
      {category === 'obstructions' && supportsWorldSpawn(template) && <WorldSpawnEditor
        custom={custom} kind={template} rule={node?.worldSpawn} onChange={rule => set('worldSpawn', rule)} />}
      {unlock}
      {category !== 'obstructions' && numeric('constructionMs', 'Construction time (ms)', 1500, 'Applies to new builds and overrides the global construction multiplier.', 0, 3600000)}
      {numeric('cycleMultiplier', 'Processing time multiplier', 1, '0.5 = twice as fast; 2 = half as fast. Applies to timed processing, not passive routing.', 0.01, 100, 'any')}
      {numeric('capacity', 'Output / vehicle capacity', capabilities.defaultCapacity ?? 5, 'Existing stock is retained when lowering capacity; output waits for room.', 1)}
      {numeric('inputCapacity', 'Input buffer capacity', capabilities.inputCapacity ?? 5, 'Overrides this node’s input limit. Existing stock is retained.', 1)}
      {capabilities.behavior === 'resource' && <p className="mods-help">Use Connections &amp; construction for starting capacity. Explicit sockets or a socket sharing override replace the research progression for this reserve.</p>}
      {bool('customSockets', 'Use explicit sockets instead of dynamic recipe / resource sockets', false)}
      <PortEditor options={families} label="Input connections" value={(patch.input ?? base.input) as PortFamily[]} onChange={v => set('input', v)} reset={patch.input !== undefined ? () => set('input', undefined) : undefined} />
      <PortEditor options={families} label="Output connections" value={(patch.output ?? base.output) as PortFamily[]} onChange={v => set('output', v)} reset={patch.output !== undefined ? () => set('output', undefined) : undefined} />
      <p className="mods-help">Explicit sockets override recipe-derived sockets. Recipes still require their declared ingredients. Built-in behaviors retain their routing roles: for example, Filters separate selected and remaining items.</p>
      {bool('multiInput', 'Allow multiple cables per input socket', Boolean(capabilities.multiInput))}
      {bool('multiOutput', 'Allow multiple cables per output socket', Boolean(capabilities.multiOutput))}
      {numeric('maxInputConnections', 'Maximum incoming cables per node', 1000, 'Blank keeps the base rules. 0 disallows incoming cables. Other built-in placement and routing rules still apply.', 0, 1000)}
      {numeric('maxOutputConnections', 'Maximum outgoing cables per node', 1000, 'Blank keeps the base rules. 0 disallows outgoing cables.', 0, 1000)}
      {bool('worldObstacle', 'Blocks cables', Boolean(capabilities.worldObstacle), 'Applying rejects a change that would obstruct attached cables or overlap existing nodes.')}
      {numeric('obstructionScale', 'Physical size multiplier', 1, 'Scales the footprint. Existing placements must remain valid.', .25, 2, 'any')}
      {numeric('dispatchMs', 'Shipment dispatch interval override (ms)', 5000, 'For this source node type. Roads use it instead of vehicle/global timing; ordinary cable launches wait between successful dispatches.', 100, 600000)}
      {numeric('cableTravelMs', 'Outgoing cable travel time override (ms)', 1000, 'For future shipments from this node type.', 100, 60000)}
      {numeric('cablePayload', 'Outgoing ordinary cable payload', 1, 'For ordinary cable shipments. Special fluid/waste batch rules remain separate.', 1, 10000)}
      {template === 'treePlanter' && <BagEditor label="Growth ingredients" options={itemOptions} value={(patch.planterInputs ?? { wood: 10, 'iron-plate': 1, stone: 1 }) as Partial<Record<ItemId, number>>} onChange={value => set('planterInputs', value)} reset={reset('planterInputs')} />}
      {capabilities.behavior === 'recipe' && <ListEditor label="Available recipes" value={(patch.recipeIds ?? BASE.groups[template] ?? []) as string[]} options={entriesFor('recipes', draft)} onChange={v => set('recipeIds', v)} reset={patch.recipeIds !== undefined ? () => set('recipeIds', undefined) : undefined} />}
      {category === 'obstructions' && <>
        {custom && <>
          <Field label="Reserve material" reset={reset('resourceItem')}>
            <Select value={String(patch.resourceItem ?? '')} options={itemOptions} emptyLabel="Use template material" onChange={value => set('resourceItem', value || undefined)} />
          </Field>
          {node?.worldSpawn === undefined && numeric('worldChance', 'Template replacement chance (0–1)', 0.25, 'Without a spawn rule, this reserve can replace its template when the template would appear.', 0, 1, 'any')}
        </>}
        {capabilities.behavior === 'resource' && numeric('resourceCapacity', 'New natural reserve capacity', 1000, 'Overrides the generated finite reserve baseline; saved terrain factors then apply. Existing reserves and infinite Golem sources retain their rules.', 1, 100000000)}
      </>}
    </>}
  </>;
}

const DISCOVERY_CONDITIONS = [
  ['connection', 'Create a connection'], ['assembler-built', 'Build an Assembler'], ['simple-core-produced', 'Produce a Simple Core'],
  ['basic-core-produced', 'Produce a Basic Core'], ['wood-extracted', 'Extract Wood'], ['motor-produced', 'Produce a Motor'],
  ['metal-extracted', 'Extract metal'], ['plate-produced', 'Produce a Plate'], ['refiner-unlocked', 'Unlock Refiner'],
  ['refiner-produced', 'Produce with a Refiner'], ['monster-camp', 'Find a settlement'], ['encounter', 'Encounter a selected node'],
  ['dwarven-mythril-produced', 'Extract guarded Dwarven Mythril'], ['precision-control', 'Complete Precision Control'],
  ['complex-core-produced', 'Produce a Complex Core'], ['complex-core-unlocked', 'Unlock Complex Core'],
] as const;

function ResearchExtras({ id, draft, update }: { id: string; draft: GameMod; update: UpdateDraft }) {
  const patch = draft.research[id] ?? {};
  const trigger = Object.hasOwn(patch, 'trigger') ? patch.trigger : BASE.research.find(project => project.id === id)?.trigger;
  const nodes = [...entriesFor('production', draft), ...entriesFor('logistics', draft), ...entriesFor('obstructions', draft)];
  const edit = (change: (project: GameMod['research'][string]) => void) => update(mod => change(mod.research[id] ??= {}));
  type Effect = NonNullable<GameMod['research'][string]['effects']>[number];
  const effect = (index: number, key: keyof Effect, value: string | number | undefined) => edit(project => {
    const next = { ...project.effects![index], [key]: value };
    if (value === undefined) delete next[key];
    project.effects![index] = next as Effect;
  });
  return <>
    {id !== 'resourceSocketCapacity' && <Field label="Completion condition" hint="Inherit keeps the original condition. Paid research uses the Research Center; automatic discoveries complete when their condition is met.">
      <Select value={!Object.hasOwn(patch, 'trigger') ? 'inherit' : trigger?.id ?? 'paid'} options={[['inherit', 'Inherit'], ['paid', 'Paid research'], ...DISCOVERY_CONDITIONS]} onChange={value => edit(project => {
        if (value === 'inherit') delete project.trigger;
        else project.trigger = value === 'paid' ? null : { id: value as NonNullable<typeof trigger>['id'], pending: DISCOVERY_CONDITIONS.find(([key]) => key === value)?.[1] ?? '', complete: 'Discovery complete.', ...(value === 'encounter' ? { kinds: ['forest'] as NodeKind[] } : {}) };
      })} />
    </Field>}
    {trigger && <>
      <Field label="Discovery requirement text"><input value={trigger.pending} maxLength={2000} onChange={e => edit(project => { project.trigger = { ...trigger, pending: e.target.value }; })} /></Field>
      <Field label="Discovery completed text"><input value={trigger.complete} maxLength={2000} onChange={e => edit(project => { project.trigger = { ...trigger, complete: e.target.value }; })} /></Field>
      {trigger.id === 'encounter' && <ListEditor label="Encounter node types" options={nodes} value={trigger.kinds ?? []} onChange={kinds => edit(project => { project.trigger = { ...trigger, kinds: kinds as NodeKind[] }; })} />}
    </>}
    <fieldset className="mods-bag"><legend>Completed research effects</legend><p className="mods-help">Cycle factors multiply once per completed rank. Capacities set the node type’s limit; later declared effects take precedence. Existing stock and earned ranks are retained.</p>
      {(patch.effects ?? []).map((value, index) => <fieldset className="mods-bag" key={index}><legend>Effect {index + 1}</legend>
        <Field label={`Effect ${index + 1} node`}><Select value={value.node} options={nodes} onChange={node => effect(index, 'node', node)} /></Field>
        <Numeric label={`Effect ${index + 1} cycle multiplier`} value={value.cycleMultiplier} base={1} min={.01} max={100} step="any" onChange={v => effect(index, 'cycleMultiplier', v)} />
        <Numeric label={`Effect ${index + 1} output capacity`} value={value.capacity} base={5} min={1} onChange={v => effect(index, 'capacity', v)} />
        <Numeric label={`Effect ${index + 1} input capacity`} value={value.inputCapacity} base={5} min={1} onChange={v => effect(index, 'inputCapacity', v)} />
        <button onClick={() => edit(project => { project.effects = project.effects!.filter((_, i) => i !== index); })}>Remove effect {index + 1}</button>
      </fieldset>)}
      <button disabled={(patch.effects?.length ?? 0) >= 16} onClick={() => edit(project => { (project.effects ??= []).push({ node: 'refiner', cycleMultiplier: .9 }); })}>+ Add research effect</button>
    </fieldset>
  </>;
}

function WorldSpawnEditor({ custom, kind, rule, onChange }: { custom: boolean; kind: NodeKind; rule?: ModWorldSpawn; onChange(rule?: ModWorldSpawn): void }) {
  if (!rule) return <fieldset className="mods-bag">
    <legend>Spawning & placement</legend>
    <button type="button" onClick={() => onChange({ mode: 'add', minTier: 1, maxTier: WORLD_SPAWN_MAX_TIER, chance: 1, count: 1, region: 'anywhere' })}>+ Add spawn rule</button>
  </fieldset>;
  const set = <K extends keyof ModWorldSpawn>(key: K, value: ModWorldSpawn[K]) => {
    const next = { ...rule };
    if (value === undefined) delete next[key];
    else next[key] = value;
    onChange(next);
  };
  return <fieldset className="mods-bag">
    <legend>Spawning & placement</legend>
    <p className="mods-help">Applies when a map is first generated. Tiers above 9 need a larger world. Home, fixed corner locations, Dwarven settlements and progression Golems keep their generation rules. Saved terrain still modifies eligible reserves and removes generated Forests in Badlands.</p>
    {!custom && <Field label="Spawn behavior" hint={kind === 'monster-camp' ? 'Controls Goblin camps. Dwarven settlements keep their usual spawns.' : 'Replace removes the usual spawns on all new maps and uses this rule instead.'}>
      <Select value={rule.mode ?? 'add'} options={[[ 'add', 'Add to normal spawns' ], [ 'replace', 'Replace normal spawns' ]]} onChange={value => set('mode', value as ModWorldSpawn['mode'])} />
    </Field>}
    <Numeric label="Minimum map tier" value={rule.minTier} base={1} min={1} max={WORLD_SPAWN_MAX_TIER} resettable={false} onChange={value => set('minTier', value)} />
    <Numeric label="Maximum map tier" value={rule.maxTier} base={WORLD_SPAWN_MAX_TIER} min={1} max={WORLD_SPAWN_MAX_TIER} resettable={false} onChange={value => set('maxTier', value)} />
    <Numeric label="Spawn chance (%)" hint="Rolled once per eligible map." value={rule.chance === undefined ? undefined : Number((rule.chance * 100).toPrecision(15))} base={100} min={0} max={100} step="any" resettable={false} onChange={value => set('chance', value === undefined ? undefined : value / 100)} />
    <Numeric label="Count per successful map" value={rule.count} base={1} min={1} max={WORLD_SPAWN_MAX_COUNT} resettable={false} onChange={value => set('count', value)} />
    <Field label="Playfield region" hint="The obstruction’s center must be in this region. If a clear spot can’t be found, the spawn is skipped.">
      <Select value={rule.region ?? 'anywhere'} options={Object.entries(WORLD_SPAWN_REGIONS)} onChange={value => set('region', value as ModWorldSpawn['region'])} />
    </Field>
    <button type="button" onClick={() => onChange(undefined)}>Remove spawn rule</button>
  </fieldset>;
}

function ListEditor({ label, value, options, onChange, reset }: { label: string; value: string[]; options: ReadonlyArray<readonly string[]>; onChange(value: string[]): void; reset?: () => void }) {
  const [choice, setChoice] = useState('');
  return <fieldset className="mods-bag"><legend>{label}</legend>{reset && <button onClick={reset}>Reset {label.toLowerCase()}</button>}{value.map(id => <div className="mods-list-row" key={id}><span>{options.find(([key]) => key === id)?.[1] ?? id}</span><button aria-label={`Remove ${options.find(([key]) => key === id)?.[1] ?? id} from ${label}`} onClick={() => onChange(value.filter(key => key !== id))}>×</button></div>)}<div className="mods-actions"><Select label={`Add to ${label}`} value={choice} options={options.filter(([id]) => !value.includes(id))} emptyLabel="Choose an entry…" onChange={setChoice} /><button disabled={!choice || value.includes(choice)} onClick={() => { onChange([...value, choice]); setChoice(''); }}>+ Add</button></div></fieldset>;
}
function ChanceEditor({ value, options, onChange, reset }: { options: ModOption[]; value: Array<{ item: ItemId; amount: number; probability: number }>; onChange(value: Array<{ item: ItemId; amount: number; probability: number }>): void; reset?: () => void }) {
  return <fieldset className="mods-bag"><legend>Chance products</legend>{reset && <button onClick={reset}>Reset chance products</button>}{value.map((chance, index) => <div className="mods-chance-row" key={index}><Select label={`Chance product ${index + 1} item`} value={chance.item} options={options} onChange={v => onChange(value.map((c, i) => i === index ? { ...c, item: v as ItemId } : c))} /><label>Amount<input type="number" min={1} max={1000000} value={chance.amount} onChange={e => onChange(value.map((c, i) => i === index ? { ...c, amount: Number(e.target.value) } : c))} /></label><label>Chance (0–1)<input type="number" min={0} max={1} step={0.01} value={chance.probability} onChange={e => onChange(value.map((c, i) => i === index ? { ...c, probability: Number(e.target.value) } : c))} /></label><button aria-label={`Remove chance product ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>×</button></div>)}<button disabled={value.length >= 16} onClick={() => onChange([...value, { item: 'stone', amount: 1, probability: 0.5 }])}>+ Add chance product</button></fieldset>;
}
