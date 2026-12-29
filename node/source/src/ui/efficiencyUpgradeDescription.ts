import { isSocketProject, resourceCapacity } from '../content/resourceSockets';
import { isResearchAvailable } from '../content/research';
import { atResearchCap } from '../content/endgame';
import { getEfficiencyMultiplier } from '../content/efficiency';
import { efficiencyFactors, hasForestryCapacity, MACHINE_EFFICIENCY } from '../content/machineEfficiency';
import { isRecipeUnlocked, RECIPES, RECIPE_GROUPS } from '../content/recipes';
import { RESEARCH_CENTER_BASE_CYCLE_MS } from '../content/researchTiming';
import type { GameState, ResearchProject } from '../domain/types';
import { lakeIntakeLimit } from '../simulation/worldRules';
import { recipeSeconds } from './recipePresentation';

const seconds = (ms: number, factor: number) => `${recipeSeconds(ms * factor)} s`;

/** Compare with the owned rank without changing research, recipe costs or simulation. */
export function efficiencyUpgradeDescription(project: ResearchProject, game: GameState): string | undefined {
  if (isSocketProject(project.id)) {
    const current = resourceCapacity(game.research);
    const complete = atResearchCap(project, game.research) || (!project.repeatable && game.research.completed.includes(project.id));
    const change = complete || !isResearchAvailable(project, game.research.completed) ? '' : `Connections per reserve: ${current} → ${current + 1}. `;
    return change + (project.description || project.unlock);
  }
  // Applied mods retain their authored descriptions and may change rates/recipes.
  if (game.mod) return undefined;
  const definition = MACHINE_EFFICIENCY.find(({ family, start }) =>
    efficiencyFactors(start).some((_, index) => project.id === `${family}${start + index}`));
  if (!definition) return undefined;
  const { family, name, start } = definition;
  const target = efficiencyFactors(start)[Number(project.id.slice(family.length)) - start];
  const current = getEfficiencyMultiplier(family, game.research.completed);
  // Historical ranks describe their own effect; never advertise a downgrade as the next step.
  if (target >= current || game.research.completed.includes(project.id)) return undefined;
  const completed = [...game.research.completed, project.id];

  if (family === 'fluidLink') {
    const before = lakeIntakeLimit(game);
    const after = lakeIntakeLimit({ ...game, research: { ...game.research, completed } });
    return `Each Lake Intake: Water draw up to ${Math.round(4 / current)} → ${Math.round(4 / target)} per second.`
      + (after > before ? ` Intakes per Lake: ${before} → ${after}.` : '');
  }
  if (family === 'treePlanter') {
    const capacity = !hasForestryCapacity(game.research.completed) && hasForestryCapacity(completed)
      ? ' Growth buffers: 5 → 20; units per transfer: 1 → 10.' : '';
    return `All Tree Planters: growth unit interval ${seconds(250, current)} → ${seconds(250, target)} when supplied and unblocked.${capacity}`;
  }
  if (family === 'researchCenter') {
    return `All Research Centers: payment cycle ${seconds(RESEARCH_CENTER_BASE_CYCLE_MS, current)} → ${seconds(RESEARCH_CENTER_BASE_CYCLE_MS, target)} when supplied.`;
  }
  if (family === 'extractor') {
    return `All Extractors: cycle ${seconds(5000, current)} → ${seconds(5000, target)} with accessible reserves and output space.`;
  }

  const recipes = (RECIPE_GROUPS[family] ?? []).map(id => RECIPES[id]).filter(Boolean);
  const scope = `Ordinary ${name} machines${['refiner', 'assembler', 'advancedAssembler'].includes(family) ? ' and Doublers' : ''}`;
  if (recipes.length && recipes.every(recipe => recipe.cycleMs === recipes[0].cycleMs)) {
    return `${scope}: cycle ${seconds(recipes[0].cycleMs, current)} → ${seconds(recipes[0].cycleMs, target)} when supplied and unblocked.`;
  }
  const reduction = Math.round((1 - target / current) * 1000) / 10;
  const example = recipes.find(recipe => isRecipeUnlocked(recipe.id, game.research.completed, game.research.legacyHalfRecipesUnlocked));
  return `${scope}: each recipe takes ${reduction}% less time than now when supplied and unblocked.`
    + (example ? ` For example, ${example.name}: ${seconds(example.cycleMs, current)} → ${seconds(example.cycleMs, target)}.` : '');
}
