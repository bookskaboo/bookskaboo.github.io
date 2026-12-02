import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RECIPES, RECIPE_GROUPS } from '../content/recipes';
import { getResearchProject } from '../content/research';
import type { MachineNode } from '../domain/types';
import { emptyMod } from '../mods/modTypes';
import { createInitialState, GameEngine } from '../simulation/engine';
import { nodeCycleDuration } from '../renderer/playfieldNodeState';
import { efficiencyUpgradeDescription } from './efficiencyUpgradeDescription';
import { NodeInspector } from './NodeInspector';
import { NodeRecipePicker } from './NodeRecipePicker';
import { ResearchCard } from './ResearchCard';
import { nodeRecipeCycle } from './recipeGuide';
import { recipeDuration, recipeSeconds, recipeTooltip } from './recipePresentation';
import { researchCardDetails } from './researchPresentation';

const noop = () => {};
const machine = (kind: MachineNode['kind'], id: string, recipeId?: string): MachineNode => ({
  id, kind, name: kind, recipeId, x: 1000, y: 1000, rotation: 0, input: {}, output: {},
  cycleMs: 5000, progressMs: 0, constructedAt: 0, constructionMs: 0,
});
const project = (id: string) => getResearchProject(id)!;

describe('current-to-next efficiency information', () => {
  it('compares with the actual owned rank and retains costs and accessible tooltip detail', () => {
    const game = createInitialState(504);
    game.research.completed.push('researchCenter2');
    const before = structuredClone(game);
    const upgrade = project('researchCenter3');
    const view = researchCardDetails(upgrade, game);
    expect(view.tooltip).toContain('All Research Centers: payment cycle 4 s → 3.5 s when supplied.');
    expect(view.totalRequired).toBe(Object.values(upgrade.costs).reduce<number>((sum, count) => sum + (count ?? 0), 0));
    const html = renderToStaticMarkup(<ResearchCard project={upgrade} game={game} disabled={false} expanded={false}
      tutorialChoice={false} filters={[]} onToggle={noop} />);
    expect(html).toContain('aria-description=');
    expect(html).toContain('payment cycle 4 s → 3.5 s');
    expect(html).not.toContain('30% less time');
    expect(efficiencyUpgradeDescription(upgrade, createInitialState(504))).toContain('5 s → 3.5 s');
    expect(game).toEqual(before);
  });

  it('uses the relative gain for varying recipes and names its timing example', () => {
    const game = createInitialState(504);
    game.research.completed.push('refiner3');
    const copy = efficiencyUpgradeDescription(project('refiner4'), game)!;
    expect(copy).toContain('11.8% less time than now');
    expect(copy).toContain('Iron Gear: 2.55 s → 2.25 s');
    expect(copy).not.toContain('\n');
    expect(nodeRecipeCycle(RECIPES['simple-core'], machine('refiner', 'r'), game)).toBe(4250);
  });

  it('shows world-specific intake capacity and retains the forestry capacity benefit', () => {
    const game = createInitialState(504);
    game.research.completed.push('fluidLink4', 'treePlanter5');
    expect(efficiencyUpgradeDescription(project('fluidLink5'), game)).toContain('5 → 6 per second. Intakes per Lake: 2 → 3.');
    expect(efficiencyUpgradeDescription(project('treePlanter6'), game)).toContain('0.16 s → 0.13 s');
    expect(efficiencyUpgradeDescription(project('treePlanter6'), game)).toContain('Growth buffers: 5 → 20; units per transfer: 1 → 10.');
    game.worldRulesVersion = 1;
    expect(efficiencyUpgradeDescription(project('fluidLink5'), game)).not.toContain('Intakes per Lake');
  });

  it('keeps historical ranks, unrelated projects and mod-authored copy out of next-step comparisons', () => {
    const game = createInitialState(504);
    game.research.completed.push('researchCenter3');
    expect(efficiencyUpgradeDescription(project('researchCenter2'), game)).toBeUndefined();
    expect(efficiencyUpgradeDescription(project('researchCenter3'), game)).toBeUndefined();
    expect(efficiencyUpgradeDescription(project('assembler'), game)).toBeUndefined();
    game.mod = emptyMod();
    expect(efficiencyUpgradeDescription(project('researchCenter4'), game)).toBeUndefined();
  });
});

describe('recipe times after completed upgrades', () => {
  it('updates every Refiner recipe and the open inspector after a real research payment', () => {
    const game = createInitialState(504);
    game.research.completed = ['joint', 'kiln', 'smelter', 'refiner', 'researchCenter', 'basicCore', 'automataCore', 'hydroCore', 'refiner3'];
    game.research.unlocked.push('refiner', 'researchCenter');
    const refiner = machine('refiner', 'refiner', 'iron-gear');
    const lab = machine('researchCenter', 'lab');
    lab.x = 2000;
    lab.input = Object.fromEntries(Object.keys(project('refiner4').costs).map(item => [item, 1]));
    game.sectors[game.activeSectorId].nodes = [refiner, lab];
    game.sectors[game.activeSectorId].connections = [];
    game.research.projectContributions = { refiner4: Object.fromEntries(Object.entries(project('refiner4').costs).map(([item, count]) => [item, count! - 1])) };
    const engine = new GameEngine(game, { autosave: false });
    expect(engine.queueResearch('refiner4')).toBe('added');
    const state = engine.getState();
    const live = engine.getSector().nodes.find(node => node.id === 'refiner')!;
    const picker = () => renderToStaticMarkup(<NodeRecipePicker game={state} engine={engine} node={live}
      skipWarnings={false} onSkipWarnings={noop} onClose={noop} persistView={false} />);
    const inspector = () => renderToStaticMarkup(<NodeInspector game={state} engine={engine} node={live}
      onClose={noop} onConfigureRecipe={noop} onOpenResearch={noop} onDelete={noop} />);
    expect(picker()).toContain('2.55 seconds per batch');
    expect(inspector()).toContain('Crafting time: 2.55 sec per batch');
    for (let time = 0; time < 5000; time += 100) engine.tick(100);
    expect(state.research.completed).toContain('refiner4');
    expect(picker()).toContain('2.25 seconds per batch');
    expect(inspector()).toContain('Crafting time: 2.25 sec per batch');
    for (const id of RECIPE_GROUPS.refiner) {
      const recipe = RECIPES[id];
      const duration = nodeRecipeCycle(recipe, live, state);
      expect(duration).toBe(recipe.cycleMs * .75);
      expect(recipeTooltip(recipe, duration)).toContain(`${recipeDuration(duration)} per batch`);
      expect(nodeCycleDuration({ ...live, recipeId: id }, state.research.completed)).toBe(duration);
    }
  });

  it.each(['rapid', 'reclaimer', 'doubler'] as const)('preserves %s instance timing after upgrades', landmark => {
    const game = createInitialState(504);
    const kind = landmark === 'reclaimer' ? 'recycler' : 'refiner';
    const recipe = landmark === 'reclaimer' ? RECIPES[RECIPE_GROUPS.recycler[0]] : RECIPES['iron-gear'];
    const node = { ...machine(kind, 'special', recipe.id), landmark };
    const before = nodeRecipeCycle(recipe, node, game);
    game.research.completed.push(`${kind}7`);
    const after = nodeRecipeCycle(recipe, node, game);
    expect(after).toBe(landmark === 'doubler' ? recipe.cycleMs * .35 : before);
    expect(after).toBe(nodeCycleDuration(node, game.research.completed));
  });

  it('rounds displayed seconds to hundredths without unnecessary zeros or changing the input duration', () => {
    expect(recipeSeconds(2975)).toBe(2.98);
    expect(recipeDuration(2975)).toBe('2.98s');
    expect(recipeSeconds(125)).toBe(0.13);
    expect(recipeDuration(5000)).toBe('5s');
  });
});
