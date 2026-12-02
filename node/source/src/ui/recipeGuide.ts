import { getNodeCapabilities } from '../content/nodeCapabilities';
import { NODE_DEFINITIONS } from '../content/nodes';
import { isRecipeAvailable } from '../content/recipeAvailability';
import { RECIPES, RECIPE_GROUPS } from '../content/recipes';
import { getRecipeEfficiencyMultiplier, getRecoveryMultiplier } from '../content/efficiency';
import type { GameState, MachineNode, NodeKind, Recipe } from '../domain/types';
import { modNode } from '../mods/modRules';
import { landmarkMultiplier } from '../content/landmarks';

export const getRecipeGuideGroups = () => Object.keys(RECIPE_GROUPS)
  .filter(id => id in NODE_DEFINITIONS)
  .map(id => ({ id, node: id as NodeKind }));

export function recipeGuideGroups(game: GameState, previewRecipeId?: string) {
  return getRecipeGuideGroups().map(group => ({ ...group,
    recipes: RECIPE_GROUPS[group.id].filter(id => id === previewRecipeId || isRecipeAvailable(id, game, group.node))
      .map(id => RECIPES[id]).filter((recipe): recipe is Recipe => Boolean(recipe)),
  })).filter(group => group.recipes.length > 0);
}

export function recipeGuideCycle(recipe: Recipe, node: NodeKind, game: GameState) {
  return recipe.cycleMs * getRecipeEfficiencyMultiplier(recipe.id, getNodeCapabilities(node).efficiencyFamily, game.research.completed) * getRecoveryMultiplier(recipe, game.research.completed) * (modNode(node)?.cycleMultiplier ?? 1);
}

/** A node's recipe list and active recipe share its current instance-specific time. */
export function nodeRecipeCycle(recipe: Recipe, node: MachineNode, game: GameState) {
  if (node.landmark === 'unknown') return 5000;
  return node.landmark === 'rapid' || node.landmark === 'reclaimer'
    ? recipe.cycleMs * landmarkMultiplier(node, game, 1)
    : recipeGuideCycle(recipe, node.kind, game);
}
