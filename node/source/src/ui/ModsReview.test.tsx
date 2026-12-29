import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { activateMod, BASE_MOD_CONTENT as BASE } from '../mods/modContent';
import { createEntry, entriesFor } from '../mods/modCatalog';
import { emptyMod } from '../mods/modTypes';
import { createInitialState, GameEngine } from '../simulation/engine';
import { EntryEditor } from './ModEntryEditor';
import { ModsModal } from './ModsModal';
import { modChangeCount, modReviewRows, ModsReview } from './ModsReview';
import { recipeGuideCycle } from './recipeGuide';

afterEach(() => activateMod());

describe('current mod editor review', () => {
  it('resolves custom/base names and technical references from the draft without changing it', () => {
    const draft = emptyMod();
    const alloy = createEntry(draft, 'resources', 'Workshop Alloy');
    const project = createEntry(draft, 'research', 'Alloy permission');
    const recipe = createEntry(draft, 'recipes', 'Make alloy');
    draft.recipes[recipe] = { name: 'Make alloy', inputs: { 'command-core': 1 }, outputs: { [alloy]: 2 }, unlockResearch: project, recovery: true };
    draft.nodes.refiner = { recipeIds: [recipe] };
    const before = structuredClone(draft);
    const rows = modReviewRows(draft);
    expect(rows.find(row => row.id === recipe && row.setting === 'Ingredients')?.value).toBe('1 Complex Core');
    expect(rows.find(row => row.id === recipe && row.setting === 'Products')?.value).toBe('2 Workshop Alloy');
    expect(rows.find(row => row.id === recipe && row.setting === 'Unlock research')?.value).toBe('Alloy permission');
    expect(rows.find(row => row.id === 'refiner')?.value).toBe('Make alloy');
    expect(rows.find(row => row.setting === 'Recovery recipe')?.value).toBe('On');
    expect(draft).toEqual(before);
  });

  it('reviews the frozen base even when another applied package renames its runtime catalog', () => {
    const active = emptyMod(); active.resources.wood = { name: 'Unrelated timber' }; activateMod(active);
    const draft = emptyMod(); draft.recipes.charcoal = { inputs: { wood: 2 } };
    expect(modReviewRows(draft)[0].value).toBe('2 Wood');
    expect(BASE.names.wood).toBe('Wood');
  });

  it('distinguishes inactive presets, counts each preset once and preserves draft defaults', () => {
    const draft = emptyMod(); draft.rules.roadTransferMs = 5000;
    const selected = createEntry(draft, 'connections', 'Fast Roads');
    draft.profiles!.connections!.entries[selected].rules.roadTransferMs = 2000;
    const inactive = createEntry(draft, 'connections', 'Slow Roads');
    draft.profiles!.connections!.entries[inactive].rules.roadTransferMs = 10000;
    draft.profiles!.connections!.selected = selected;
    const before = structuredClone(draft);
    const rows = modReviewRows(draft);
    expect(modChangeCount(draft)).toBe(3);
    expect(rows.find(row => row.id === selected)).toMatchObject({ setting: 'Selected preset', value: 'Overrides factory defaults when applied. Road dispatch interval (ms): 2000' });
    expect(rows.find(row => row.id === inactive)?.value).toContain('does not affect the factory');
    expect(rows.find(row => row.group === 'Factory defaults')?.value).toBe('5000');
    expect(draft).toEqual(before);
  });

  it('explains the empty-package Research boundary and uses current Production categories', () => {
    const engine = new GameEngine(createInitialState(82), { autosave: false });
    const before = structuredClone(engine.getState());
    const html = renderToStaticMarkup(<ModsModal game={engine.getState()} engine={engine} onClose={() => {}} />);
    expect(html).toContain('Research compatibility');
    expect(html).toContain('Packages cannot edit trip prices or rewards');
    expect(html).toContain('even with no overrides');
    expect(html).toContain('Extractors, including Lake Intakes');
    expect(renderToStaticMarkup(<ModsReview mod={emptyMod()} />)).toContain('still marks the factory as modded');
    const production = entriesFor('production', emptyMod()).map(([id]) => id);
    expect(production).toContain('extractor');
    expect(entriesFor('obstructions', emptyMod()).map(([id]) => id)).not.toContain('extractor');
    expect(engine.getState()).toEqual(before);
  });

  it('describes recovery as grouping and gives flagged/unflagged recipes the same upgraded machine timing', () => {
    const game = createInitialState(82); game.research.completed.push('refiner3');
    const draft = emptyMod(); draft.nodes.refiner = { cycleMultiplier: 0.5 }; activateMod(draft);
    const recipe = { ...BASE.recipes.charcoal, cycleMs: 10000 };
    expect(recipeGuideCycle({ ...recipe, recovery: true }, 'refiner', game)).toBe(recipeGuideCycle({ ...recipe, recovery: false }, 'refiner', game));
    expect(recipeGuideCycle(recipe, 'refiner', game)).toBeLessThan(5000);
    const html = renderToStaticMarkup(<EntryEditor category="recipes" id="charcoal" draft={draft} update={() => {}} />);
    expect(html).toContain('Recovery recipe');
    expect(html).toContain('this setting adds no speed bonus');
    expect(html).not.toContain('Applies recovery efficiency research');
  });
});
