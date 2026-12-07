import type { GameState } from '../domain/types';
import type { ModRules } from './modTypes';
import { BASE_MOD_RULES, effectiveModRules } from './modRules';
import { extraRuleKeys } from './modSettings';
import { validateMod } from './modValidation';
import { emptyMod } from './modTypes';

export const WORLD_LAYOUT_KEYS = [...extraRuleKeys('maps').filter(key => /Weight$|Count$|Tier$/.test(key)), ...extraRuleKeys('obstructions').filter(key => /Count$/.test(key))];
export const worldLayoutSettings = (state: GameState) => ({ ...BASE_MOD_RULES, ...state.modLayoutSettings });
export function proposedLayoutSettings(state: GameState, mod: GameState['mod']) {
  const rules = effectiveModRules(mod);
  const map = mod?.profiles?.maps;
  const declared = { ...mod?.rules, ...(map?.selected ? map.entries[map.selected]?.rules : {}) };
  const next = { ...state.modLayoutSettings };
  for (const key of WORLD_LAYOUT_KEYS) if (declared[key] !== undefined) {
    if (rules[key] === BASE_MOD_RULES[key]) delete next[key]; else next[key] = rules[key];
  }
  return next as ModRules;
}
export const customLandmarks = (rules?: ModRules) => Object.keys(rules ?? {}).some(key => ['rapidCount', 'triCount', 'doublerCount', 'reclaimerCount', 'unknownCount', 'landmarkMinTier', 'landmarkMaxTier'].includes(key));
export function validateLayoutSettings(state: GameState) {
  if (state.modLayoutSettings === undefined) return;
  if (!state.modLayoutSettings || Array.isArray(state.modLayoutSettings) || Object.keys(state.modLayoutSettings).some(key => !WORLD_LAYOUT_KEYS.includes(key as typeof WORLD_LAYOUT_KEYS[number]))) throw Error('Invalid saved mod generation settings.');
  const mod = emptyMod(); mod.rules = state.modLayoutSettings;
  validateMod(mod);
}
