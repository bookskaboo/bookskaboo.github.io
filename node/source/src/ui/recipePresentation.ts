import { ITEM_NAMES, materialTypeName } from '../content/items';
import type { ItemId, Recipe } from '../domain/types';

export const recipeSeconds = (ms: number) => Number((ms / 1000).toFixed(2));
export const recipeDuration = (ms: number) => `${recipeSeconds(ms)}s`;

export const recipeIngredientName = (recipe: Recipe, item: ItemId) =>
  recipe.id.startsWith('recycle-') ? materialTypeName(item) : ITEM_NAMES[item];

export function recipeTooltip(recipe: Recipe, cycleMs = recipe.cycleMs) {
  const materials = (bag: Recipe['inputs']) => (Object.entries(bag) as Array<[ItemId, number]>).map(([item, count]) => `${count} ${recipeIngredientName(recipe, item)}`).join(' + ');
  const chance = (recipe.chanceOutputs ?? []).map(output => `+ ${output.amount} ${ITEM_NAMES[output.item]} (${Number((output.probability * 100).toFixed(2))}% independent chance)`).join(' ');
  const timing = `${recipeDuration(cycleMs)} per batch${cycleMs !== recipe.cycleMs ? ` · base ${recipeDuration(recipe.cycleMs)}` : ''}`;
  return `${materials(recipe.inputs) || 'No ingredients'} → ${materials(recipe.outputs) || 'No output'}${chance ? ` ${chance}` : ''}. ${timing}.`;
}
