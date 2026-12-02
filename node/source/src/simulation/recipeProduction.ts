import { BOT_ITEMS, SUPPRESSION_BOT } from '../content/botAssembly';
import { getRecoveryMultiplier } from '../content/efficiency';
import { SEVEN_CORES } from '../content/endgame';
import { landmarkRecipeAllowed, landmarkYield } from '../content/landmarks';
import { getNodeCapabilities } from '../content/nodeCapabilities';
import { LATE_RECIPES } from '../content/progression';
import { getBotPlantBuild, isRecipeUnlocked, RECIPES, RETIRED_RECIPES } from '../content/recipes';
import type { GameState, ItemId, MachineNode, Recipe } from '../domain/types';
import { modNode, modNodeTemplate } from '../mods/modRules';
import { isCustomContentId } from '../mods/modTypes';
import { queueOutputs } from './mixedOutput';

const totalItems = (bag: MachineNode['output']) => Object.values(bag).reduce<number>((total, count) => total + (count ?? 0), 0);

function recordProduction(state: GameState, node: MachineNode, outputs: MachineNode['output']) {
  for (const [item, count] of Object.entries(outputs) as [ItemId, number][]) {
    state.produced![item] = (state.produced![item] ?? 0) + (count ?? 0);
  }
  if (modNodeTemplate(node.kind) === 'refiner' && totalItems(outputs) > 0) state.hasProducedWithRefiner = true;
}

/** Simple recipes pay at completion, retain elapsed remainder and emit no committed batch. */
export function simulateSimpleRecipe(state: GameState, node: MachineNode, elapsedMs: number, multiplier: number): Recipe | undefined {
  const recipe = node.recipeId ? RECIPES[node.recipeId] : undefined;
  if (!recipe || (SEVEN_CORES.includes(recipe.id as ItemId) && !isRecipeUnlocked(recipe.id, state.research.completed, state.research.legacyHalfRecipesUnlocked))) return;
  const hasInputs = Object.entries(recipe.inputs).every(([item, count]) => (node.input[item as ItemId] ?? 0) >= (count ?? 0));
  const hasOutputRoom = totalItems(node.output) + totalItems(recipe.outputs) <= (modNode(node.kind)?.capacity ?? 5);
  if (!hasInputs || !hasOutputRoom) {
    node.progressMs = 0;
    return;
  }
  node.progressMs += elapsedMs;
  const duration = recipe.cycleMs * multiplier;
  if (node.progressMs >= duration) {
    node.progressMs %= duration;
    for (const [item, count] of Object.entries(recipe.inputs) as [ItemId, number][]) {
      node.input[item] = (node.input[item] ?? 0) - (count ?? 0);
    }
    for (const [item, count] of Object.entries(recipe.outputs) as [ItemId, number][]) {
      node.output[item] = (node.output[item] ?? 0) + (count ?? 0);
    }
    recordProduction(state, node, recipe.outputs);
    return recipe;
  }
}

function nextRecipeRandom(state: GameState) {
  let value = state.randomState ?? state.seed ?? 1;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  state.randomState = value >>> 0;
  return state.randomState / 4294967296;
}

function batchOutputCapacity(node: MachineNode) {
  return modNode(node.kind)?.capacity ?? node.capacity ?? getNodeCapabilities(node.kind).defaultCapacity ?? 5;
}

/** Returns false only when the caller should run the simple recipe path instead. */
export function simulateExtendedRecipe(state: GameState, node: MachineNode, elapsedMs: number, multiplier: number): boolean {
  const automatic = getNodeCapabilities(node.kind).behavior === 'bot-assembly';
  const recycler = node.kind === 'recycler';
  const activeId = node.batch?.recipeId ?? node.recipeId;
  const selectedRecipe = automatic && !node.batch
    ? getBotPlantBuild(node, state.research.completed)?.recipe
    : activeId ? RECIPES[activeId] : undefined;
  const recipe = selectedRecipe && node.landmark === 'reclaimer'
    ? { ...selectedRecipe, inputs: Object.fromEntries(Object.entries(selectedRecipe.inputs).filter(([item]) => item !== 'water')) }
    : selectedRecipe;

  if (recipe && !node.batch && !landmarkRecipeAllowed(node, recipe)) return true;
  if (!recipe) {
    if (recycler) node.progressMs = 0;
    return automatic || recycler;
  }
  if (RETIRED_RECIPES.has(recipe.id) && !node.batch) {
    delete node.recipeId;
    node.progressMs = 0;
    return true;
  }
  if (node.landmark !== 'doubler' && !automatic && !recycler && !node.batch && !isCustomContentId(recipe.id)
    && !recipe.chanceOutputs?.length && !Object.hasOwn(LATE_RECIPES, recipe.id)
    && !['advancedAssembler', 'hydroProcessor', 'separationFurnace'].includes(modNodeTemplate(node.kind))) return false;
  if (recipe.unlockResearch && !isRecipeUnlocked(recipe.id, state.research.completed, state.research.legacyHalfRecipesUnlocked) && !node.batch) return true;

  if (!node.batch) {
    const inputs = (Object.entries(recipe.inputs) as [ItemId, number][]).map(([item, count]) => {
      const actualItem = recycler && item === SUPPRESSION_BOT ? BOT_ITEMS.find(bot => (node.input[bot] ?? 0) >= count) ?? item : item;
      return [actualItem, count] as const;
    });
    if (!inputs.every(([item, count]) => (node.input[item] ?? 0) >= count)) {
      node.progressMs = 0;
      return true;
    }
    // Reserve the maximum possible yield before paying or advancing the random stream.
    const maximumOutputs = { ...recipe.outputs };
    for (const output of recipe.chanceOutputs ?? []) maximumOutputs[output.item] = (maximumOutputs[output.item] ?? 0) + output.amount;
    const outputSpace = totalItems(maximumOutputs) * landmarkYield(node);
    const capacity = batchOutputCapacity(node);
    const reservedSpace = node.landmark === 'doubler' ? Math.min(outputSpace, capacity) : outputSpace;
    if (outputSpace > 0 && totalItems(node.output) + reservedSpace > capacity) {
      node.progressMs = 0;
      return true;
    }
    const outputs = { ...recipe.outputs };
    for (const output of recipe.chanceOutputs ?? []) {
      if (nextRecipeRandom(state) < output.probability) outputs[output.item] = (outputs[output.item] ?? 0) + output.amount;
    }
    for (const item of Object.keys(outputs) as ItemId[]) outputs[item]! *= landmarkYield(node);
    for (const [item, count] of inputs) node.input[item] = (node.input[item] ?? 0) - count;
    node.batch = { recipeId: recipe.id, outputs };
    node.progressMs = 0;
  }

  if (node.batch.finished && node.landmark === 'doubler') {
    releaseDoublerBatch(state, node);
    return true;
  }
  node.progressMs += elapsedMs;
  const duration = recipe.cycleMs * multiplier * getRecoveryMultiplier(recipe, state.research.completed);
  if (node.progressMs >= duration) {
    if (node.landmark === 'doubler') {
      node.batch.finished = true;
      node.progressMs = duration;
      releaseDoublerBatch(state, node);
      return true;
    }
    queueOutputs(node, node.batch.outputs);
    recordProduction(state, node, node.batch.outputs);
    if (automatic || recycler) node.lastRecipeId = recipe.id;
    delete node.batch;
    node.progressMs = 0;
    if (RETIRED_RECIPES.has(recipe.id)) delete node.recipeId;
  }
  return true;
}

/** Completed oversized batches drain in saved order without enlarging ordinary buffers. */
function releaseDoublerBatch(state: GameState, node: MachineNode) {
  let room = Math.max(0, batchOutputCapacity(node) - totalItems(node.output));
  for (const [item, count] of Object.entries(node.batch!.outputs) as [ItemId, number][]) {
    const emitted = Math.min(room, count);
    if (!emitted) continue;
    queueOutputs(node, { [item]: emitted });
    node.batch!.outputs[item]! -= emitted;
    state.produced![item] = (state.produced![item] ?? 0) + emitted;
    room -= emitted;
    if (modNodeTemplate(node.kind) === 'refiner') state.hasProducedWithRefiner = true;
  }
  if (totalItems(node.batch!.outputs) === 0) {
    delete node.batch;
    node.progressMs = 0;
  }
}
