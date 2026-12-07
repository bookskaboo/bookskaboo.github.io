import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import type { GameState, MachineNode, NodeKind } from '../domain/types';
import { createInitialState, GameEngine } from '../simulation/engine';
import { activateMod } from './modContent';
import { emptyMod } from './modTypes';
import { validateMod } from './modValidation';
import { modNode, modRule } from './modRules';
import { EXTRA_MOD_SETTINGS } from './modSettings';
import { exportMod, importMod } from './modSharing';
import { MaterialIcon } from '../ui/MaterialIcon';
import { EntryEditor } from '../ui/ModEntryEditor';
import { BOT_STRENGTH } from '../content/botAssembly';
import { WASTE_ITEMS } from '../content/progression';
import { isFluidItem } from '../content/items';
import { getEffectiveNodeInputFamilies } from '../content/nodes';
import { expandPortFamily } from '../simulation/connectionRules';
import { cartUpgrade, vehiclePayload, vehicleDispatchMs } from '../content/cartUpgrades';
import { lakeIntakeLimit } from '../simulation/worldRules';
import { simulatePlanter } from '../content/forestry';
import { getGoblinAttackRequirement } from '../content/goblinSettlements';
import { golemApCost } from '../content/resourceGolems';
import { regenerateGuardedResources } from '../simulation/guardedResources';
import { normalizeLegacy } from '../persistence/saves';
import { getEfficiencyMultiplier } from '../content/efficiency';
import { generateMapTerrains, applyMapTerrain } from '../simulation/mapTerrain';

afterEach(() => activateMod());
const node = (kind: NodeKind, id: string = kind, x = 900): MachineNode => ({ id, kind, name: id, x, y: 1000, rotation: 0, input: {}, output: {}, progressMs: 0, cycleMs: 1000, constructedAt: 0, constructionMs: 0 });
function setup(nodes: MachineNode[] = []) { const state = createInitialState(82); state.sectors['5,5'].nodes = nodes; return new GameEngine(state, { autosave: false }); }
const advance = (engine: GameEngine, ms: number) => { for (let t = 0; t < ms; t += 100) engine.tick(100); };

describe('expanded data mod controls', () => {
  it('validates every numeric setting and preserves them through sharing', () => {
    const mod = emptyMod();
    for (const [key, field] of Object.entries(EXTRA_MOD_SETTINGS)) mod.rules[key as keyof typeof EXTRA_MOD_SETTINGS] = field.base;
    expect(importMod(exportMod(validateMod(mod)))).toEqual(mod);
    for (const key of ['pumpWater', 'trainCapacity', 'campCheckMs', 'riverCount', 'cableDistanceMs'] as const) {
      const invalid = structuredClone(mod); invalid.rules[key] = Infinity; expect(() => validateMod(invalid)).toThrow();
    }
    mod.rules.riverMinTier = 8; expect(() => validateMod(mod)).toThrow(/minimum tier/);
  });

  it('applies artwork, material families and Bot AP while restoring clean catalogs', () => {
    const mod = emptyMod(); mod.resources.wood = { art: 'iron-gear', fluid: true, waste: true }; mod.resources['suppression-bot'] = { attackPower: 8 };
    activateMod(validateMod(mod));
    expect(renderToStaticMarkup(<MaterialIcon item="wood" />)).toContain('data-item-art="iron-gear"');
    expect(isFluidItem('wood')).toBe(true); expect(expandPortFamily('FLUID')).toContain('wood'); expect(WASTE_ITEMS).toContain('wood'); expect(BOT_STRENGTH['suppression-bot']).toBe(8);
    activateMod(); expect(isFluidItem('wood')).toBe(false); expect(WASTE_ITEMS).not.toContain('wood'); expect(BOT_STRENGTH['suppression-bot']).toBe(1);
  });

  it('rejects conflicting AP aliases and invalid artwork or scripts', () => {
    const mod = emptyMod(); mod.resources.wood = { art: 'mod-missing' }; expect(() => validateMod(mod)).toThrow(/artwork/);
    mod.resources = { 'bot-f1-g2': { attackPower: 7 }, 'bot-f2-g1': { attackPower: 8 } }; expect(() => validateMod(mod)).toThrow(/aliases/);
    mod.resources = { wood: { attackPower: 4 } }; expect(() => validateMod(mod)).toThrow(/Bot/);
    mod.resources = {}; mod.research['mod-test'] = { name: 'Unsafe', costs: { wood: 1 }, effects: [{ node: 'refiner', script: 'bad' } as never] }; expect(() => validateMod(mod)).toThrow(/unknown/);
  });

  it('charges the configured Planter bill once and derives its sockets', () => {
    const engine = setup(); const mod = emptyMod(); mod.rules.planterGrowth = 7; mod.nodes.treePlanter = { planterInputs: { copper: 2 } }; engine.applyMod(mod);
    const planter = node('treePlanter'); planter.input.copper = 2;
    expect(getEffectiveNodeInputFamilies(planter, [])).toEqual(['copper']);
    simulatePlanter(engine.getState(), planter, 250); expect(planter.input.copper).toBe(0); expect(planter.output['forest-growth']).toBe(1); expect(planter.growthCredit).toBe(6);
    simulatePlanter(engine.getState(), planter, 250); expect(planter.output['forest-growth']).toBe(2); expect(planter.growthCredit).toBe(5);
  });

  it('uses Pump output and version-aware Intake limits', () => {
    const lake = node('lake', 'lake', 500), pump = node('fluidLink', 'pump', 1000); const engine = setup([lake, pump]);
    engine.getState().sectors['5,5'].connections = [{ id: 'water', from: 'lake', to: 'pump', createdAt: 0 }];
    const mod = emptyMod(); mod.rules = { pumpWater: 9, lakeIntakes: 5, lakeIntakesRank5: 6, lakeIntakesRank6: 7 }; engine.applyMod(mod);
    expect(lakeIntakeLimit(engine.getState())).toBe(5); engine.getState().research.completed.push('fluidLink6'); expect(lakeIntakeLimit(engine.getState())).toBe(7);
    engine.getState().research.completed = []; advance(engine, 1000); expect(engine.getState().sectors['5,5'].nodes.find(n => n.id === 'pump')!.output.water).toBe(9);
  });

  it('consumes the configured Drill bill and retains its resulting reserve on removal', () => {
    const drill = node('miningDrill'); drill.input.motor = 3; const engine = setup([drill]); const mod = emptyMod(); mod.rules = { drillMotors: 3, drillYield: 77 }; engine.applyMod(mod);
    advance(engine, 3000); const result = engine.getState().sectors['5,5'].nodes[0]; expect(result.kind).toBe('iron'); expect(result.resourceRemaining).toBe(77);
    engine.applyMod(); expect(engine.getState().sectors['5,5'].nodes[0].resourceRemaining).toBe(77);
  });

  it('uses independent vehicle capacity, payload, freight gains and dispatch precedence', () => {
    const mod = emptyMod(); mod.rules = { cartCapacity: 13, truckCapacity: 27, trainCapacity: 50, trainCapacityGain: 3, cartPayload: 2, truckPayload: 5, trainPayload: 8, trainPayloadGain: 2, trainDispatchMs: 2300, roadTransferMs: 9000 };
    activateMod(mod); expect(cartUpgrade([]).capacity).toBe(13); expect(cartUpgrade(['trucks']).capacity).toBe(27); expect(cartUpgrade(['trains'], 2).capacity).toBe(56); expect(vehiclePayload(['trains'], 2)).toBe(12); expect(vehicleDispatchMs(['trains'])).toBe(2300);
    mod.nodes.road = { dispatchMs: 1700 }; activateMod(structuredClone(mod)); expect(vehicleDispatchMs(['trains'])).toBe(1700);
  });

  it('tunes settlement AP/refill and Golem requirements without altering saved reserve caps', () => {
    const engine = setup(); const mod = emptyMod(); mod.rules = { goblinCampAp: 11, goblinCampRefill: 4, campRefillMs: 1000, golemAp: 222, mythrilGolemAp: 333 }; engine.applyMod(mod);
    const camp = { ...node('monster-camp', 'camp'), goblinSettlement: 'camp' as const, attackRequirement: 3, campStrength: 10, suppressed: true };
    const deposit = { ...node('iron', 'deposit'), resourceItem: 'iron' as const, resourceCapacity: 20, resourceRemaining: 1, guardedCampId: 'camp' };
    const sector = engine.getState().sectors['5,5']; sector.nodes = [camp, deposit]; regenerateGuardedResources(engine.getState(), sector, 1000);
    expect(getGoblinAttackRequirement(camp)).toBe(11); expect(deposit.resourceRemaining).toBe(5); expect(deposit.resourceCapacity).toBe(20); expect(golemApCost({ golemMineral: 'mythril' })).toBe(333); expect(golemApCost({ golemMineral: 'iron' })).toBe(222);
  });

  it('executes paid research effects, rank caps and automatic discovery conditions', () => {
    const lab = node('researchCenter'); lab.input.wood = 3; const engine = setup([lab]); const mod = emptyMod();
    mod.research['mod-speed'] = { name: 'Workshop speed', costs: { wood: 1 }, repeatable: true, maxRank: 2, effects: [{ node: 'refiner', cycleMultiplier: .5, capacity: 12 }] };
    mod.research['mod-discovery'] = { name: 'A cable', costs: {}, trigger: { id: 'connection', pending: 'Create a connection.', complete: 'Connected.' } };
    mod.research.refiner3 = { efficiencyMultiplier: .2 }; engine.applyMod(mod);
    engine.selectResearch('mod-speed'); advance(engine, 5000); expect(engine.getState().research.repeatableCompletions?.['mod-speed']).toBe(1); expect(modNode('refiner')?.cycleMultiplier).toBe(.5); expect(modNode('refiner')?.capacity).toBe(12);
    engine.selectResearch('mod-speed'); advance(engine, 5000); expect(modNode('refiner')?.cycleMultiplier).toBe(.25); engine.selectResearch('mod-speed'); expect(engine.getState().research.selected).not.toBe('mod-speed');
    engine.getState().hasCreatedConnection = true; advance(engine, 100); expect(engine.getState().research.completed).toContain('mod-discovery'); expect(getEfficiencyMultiplier('refiner', ['refiner3'])).toBe(.2);
  });

  it('retains custom generation layouts through removal, save/load and Undo', () => {
    const engine = setup(); const mod = emptyMod(); mod.rules = { badlandsWeight: 5, grasslandWeight: 1, desertWeight: 0, rockyWeight: 0, riverCount: 0, mountainCount: 0, chasmCount: 0, rapidCount: 0, triCount: 0, doublerCount: 0, reclaimerCount: 0, unknownCount: 0 };
    engine.applyMod(mod); const state = engine.getState(); expect(state.borderObstructions).toEqual([]); expect(state.landmarkLayout).toEqual([]);
    expect(Object.values(state.mapTerrains!).filter(t => t === 'badlands').length).toBeGreaterThan(60);
    const terrain = structuredClone(state.mapTerrains); engine.applyMod(); expect(engine.getState().mapTerrains).toEqual(terrain);
    const restored = normalizeLegacy(JSON.parse(JSON.stringify(engine.getState())) as GameState); expect(restored).not.toBeNull(); expect(new GameEngine(restored!, { autosave: false }).getState().mapTerrains).toEqual(terrain);
    engine.undo(); expect(engine.getState().mod?.rules.badlandsWeight).toBe(5);
  });

  it('keeps default terrain exact while tuning new reserve factors', () => {
    const before = generateMapTerrains(82); const mod = emptyMod(); mod.rules = { badlandsForest: 2, rockyMineral: 3 }; activateMod(mod);
    const reserve = { ...node('forest'), resourceItem: 'wood' as const, resourceCapacity: 10, resourceRemaining: 4 };
    expect(applyMapTerrain([reserve], 'badlands')[0]).toMatchObject({ resourceCapacity: 20, resourceRemaining: 8 }); expect(generateMapTerrains(82)).toEqual(before);
    expect(modRule('rockyMineral')).toBe(3);
  });

  it('rejects unsafe footprint/material changes atomically and retains stock', () => {
    const first = node('refiner', 'first', 900), second = node('refiner', 'second', 1180); first.output.wood = 5;
    const engine = setup([first, second]); const before = structuredClone(engine.getState());
    const large = emptyMod(); large.nodes.refiner = { obstructionScale: 2 }; expect(() => engine.applyMod(large)).toThrow(/overlap/); expect(engine.getState()).toEqual(before);
    const cart = node('woodenChest', 'cart'); cart.output.wood = 3; engine.getState().sectors['5,5'].nodes = [cart];
    const fluid = emptyMod(); fluid.resources.wood = { fluid: true }; expect(() => engine.applyMod(fluid)).toThrow(/fluid/); expect(engine.getState().sectors['5,5'].nodes[0].output.wood).toBe(3); expect(isFluidItem('wood')).toBe(false);
  });

  it('preserves late generated layouts and accepts explicit baseline distribution settings', () => {
    const engine = setup(); engine.getState().sectors['6,5'] = { ...engine.getState().sectors['5,5'], id: '6,5', x: 6, nodes: [], connections: [] };
    const mod = emptyMod(); mod.rules.riverCount = 0; const before = structuredClone(engine.getState()); expect(() => engine.applyMod(mod)).toThrow(/before/); expect(engine.getState()).toEqual(before);
    mod.rules.riverCount = 16; expect(() => engine.applyMod(mod)).not.toThrow(); expect(engine.getState().borderObstructions).toEqual(before.borderObstructions);
  });

  it('honors source payload, distance travel and dispatch intervals with reserved receiver room', () => {
    const source = node('refiner', 'source', 800), target = node('warehouse', 'target', 1400); source.output.wood = 10;
    const engine = setup([source, target]); engine.getState().sectors['5,5'].connections = [{ id: 'route', from: 'source', to: 'target', createdAt: 0 }];
    const mod = emptyMod(); mod.rules.cableDistanceMs = 2; mod.nodes.refiner = { cablePayload: 3, cableTravelMs: 200, dispatchMs: 2000 }; engine.applyMod(mod);
    advance(engine, 400); const transfer = engine.getState().inFlightTransfers![0]; expect(transfer.amount).toBe(3); expect(transfer.arrivesAtMs - transfer.launchedAtMs).toBe(1400);
    advance(engine, 400); expect(engine.getState().inFlightTransfers).toHaveLength(1); expect(engine.getState().sectors['5,5'].nodes[0].output.wood).toBe(7);
    advance(engine, 1100); expect(engine.getState().sectors['5,5'].nodes[1].output.wood).toBe(3);
  });

  it('keeps research effects with their owning factory across switching and saved restoration', () => {
    const first = setup(); const mod = emptyMod(); mod.research['mod-effect'] = { name: 'Effect', costs: { wood: 1 }, effects: [{ node: 'refiner', capacity: 23 }] }; first.applyMod(mod); first.getState().research.completed.push('mod-effect');
    expect(modNode('refiner')?.capacity).toBe(23); const saved = JSON.parse(JSON.stringify(first.getState()));
    const other = setup(); other.getState(); expect(modNode('refiner')).toBeUndefined(); first.getState(); expect(modNode('refiner')?.capacity).toBe(23);
    const restored = normalizeLegacy(saved); expect(restored).not.toBeNull(); new GameEngine(restored!, { autosave: false }).getState(); expect(modNode('refiner')?.capacity).toBe(23);
  });

  it('renders the added resource, production, recipe and research controls', () => {
    const mod = emptyMod();
    const render = (category: 'resources' | 'production' | 'recipes' | 'research', id: string) => renderToStaticMarkup(<EntryEditor category={category} id={id} draft={mod} update={() => {}} />);
    expect(render('resources', 'wood')).toContain('Fluid material'); expect(render('production', 'treePlanter')).toContain('Growth ingredients'); expect(render('recipes', 'charcoal')).toContain('Available machines'); expect(render('research', 'refiner3')).toContain('Completed research effects');
  });

  it('runs custom disposal and preserves inherited machine assignments', () => {
    const refiner = node('refiner'); refiner.recipeId = 'mod-dispose'; refiner.input.wood = 2; const engine = setup([refiner]);
    const mod = emptyMod(); mod.recipes['mod-dispose'] = { name: 'Dispose', inputs: { wood: 1 }, outputs: {}, cycleMs: 1000 }; mod.nodes.refiner = { recipeIds: ['mod-dispose'] }; engine.applyMod(mod);
    advance(engine, 1000); const result = engine.getState().sectors['5,5'].nodes[0]; expect(result.input.wood).toBe(1); expect(result.output).toEqual({});
  });

  it('lets an individual material payload use in-flight delivery instead of an immediate fluid batch', () => {
    const source = node('fluidLink', 'source', 800), target = node('fluidStorage', 'target', 1400); source.output.water = 12;
    const engine = setup([source, target]); engine.getState().sectors['5,5'].connections = [{ id: 'water-route', from: 'source', to: 'target', createdAt: 0 }];
    const mod = emptyMod(); mod.resources.water = { transferPayload: 3 }; engine.applyMod(mod); advance(engine, 400);
    expect(engine.getState().inFlightTransfers?.[0]).toMatchObject({ item: 'water', amount: 3 }); expect(engine.getState().sectors['5,5'].nodes[1].output.water ?? 0).toBe(0);
  });

  it('rolls back impossible landmark generation with its prior undo checkpoint intact', () => {
    const engine = setup(); const first = emptyMod(); first.resources.wood = { name: 'Timber' }; engine.applyMod(first); const original = engine.getState(), before = structuredClone(original);
    const impossible = emptyMod(); impossible.rules = { landmarkMinTier: 9, landmarkMaxTier: 9, rapidCount: 12, triCount: 12, doublerCount: 12, reclaimerCount: 4, unknownCount: 0 };
    expect(() => engine.applyMod(impossible)).toThrow(/place/); expect(engine.getState()).toBe(original); expect(engine.getState()).toEqual(before); engine.undo(); expect(engine.getState().mod).toBeUndefined();
  });

  it('regenerates dormant natural contents under current rules after removing a generation mod', () => {
    const engine = setup(); const mod = emptyMod(); mod.resources['mod-ore'] = { name: 'Test ore', color: '#aabbcc' }; mod.nodes['mod-reserve'] = { name: 'Test reserve', template: 'iron', resourceItem: 'mod-ore', worldChance: 1 }; mod.rules.rapidCount = 1; engine.applyMod(mod);
    expect(engine.getState().landmarkModContents).toBe(true); const entry = engine.getState().landmarkLayout![0]; const identity = entry.sector.nodes.find(n => n.id === entry.nodeId)!.landmark;
    engine.applyMod(); const generated = engine.ensureSector(entry.sector.x, entry.sector.y); expect(generated.nodes.some(n => n.kind.startsWith('mod-'))).toBe(false); expect(generated.nodes.find(n => n.id === entry.nodeId)?.landmark).toBe(identity);
  });
});
