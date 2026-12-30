import { ITEM_NAMES } from '../content/items';
import type { ItemId, MachineNode, WorkshopCounter } from '../domain/types';

const minute = 60_000;

export function newWorkshopCounter(startedAtMs?: number): WorkshopCounter {
  return { role: 'out', startedAtMs, totals: {}, recent: [] };
}

// Drain after routing so immediate batches and ordinary arrivals count in the same
// tick. Cosmetic pulses and cancelled transfers never reach the input buffer.
export function consumeWorkshopOutput(node: MachineNode, now: number, dt: number) {
  const counter = node.workshop;
  if (counter?.role !== 'out') return false;
  const { recent, totals } = counter;
  // Pixi sees every tick. Notify the inspector on the same tick whenever the
  // estimate advances, a sample expires or a delivery changes a reading.
  const estimating = counter.startedAtMs !== undefined && now - dt < counter.startedAtMs + minute;
  const previousLength = recent.length;
  while (recent.length && recent[0].at <= now - minute) recent.shift();
  const arrivals = Object.keys(node.input) as ItemId[];
  for (const item of arrivals) {
    const amount = node.input[item] ?? 0;
    if (!amount) continue;
    counter.startedAtMs ??= now;
    totals[item] = (totals[item] ?? 0) + amount;
    recent.push({ at: now, item, amount });
  }
  node.input = {};
  node.inputQueue = [];
  return estimating || previousLength !== recent.length || arrivals.length > 0;
}

function sampleDuration(counter: WorkshopCounter, now: number) {
  return Math.min(minute, Math.max(0, now - (counter.startedAtMs ?? now)));
}

export function workshopEstimate(counter: WorkshopCounter, now: number) {
  const elapsed = sampleDuration(counter, now);
  return counter.startedAtMs !== undefined && elapsed < minute
    ? `Estimating · ${Math.floor(elapsed / 1000)}/60 s` : '';
}

export function workshopReadings(counter: WorkshopCounter, now: number) {
  const elapsed = sampleDuration(counter, now);
  const amounts: Partial<Record<ItemId, number>> = {};
  for (const { item, amount } of counter.recent) amounts[item] = (amounts[item] ?? 0) + amount;
  // Stable within each group so the list doesn't shuffle on every delivery.
  const items = Object.keys(counter.totals) as ItemId[];
  items.sort((a, b) => Number(!!amounts[b]) - Number(!!amounts[a]));
  return items.map(item => ({
    item, name: ITEM_NAMES[item] ?? item, count: counter.totals[item]!,
    rate: elapsed < 1000 ? '—' : ((amounts[item] ?? 0) * minute / elapsed).toFixed(1),
  }));
}
