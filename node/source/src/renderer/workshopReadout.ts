import { Container, Graphics, type Text } from 'pixi.js';
import { BOT_STRENGTH } from '../content/botAssembly';
import { WORKSHOP_ACCENT } from '../content/nodes';
import { getNodeSize } from '../domain/nodeGeometry';
import type { MachineNode, WorkshopCounter } from '../domain/types';
import { workshopEstimate, workshopReadings } from '../simulation/workshopCounter';
import { centerStatusLabel, label, nodeProgressLabel } from './playfieldDrawing';

export type OutReadout = ReturnType<typeof createOutReadout>;
const compactTotal = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 });

export function createOutReadout(node: MachineNode) {
  const root = new Container();
  root.eventMode = 'none';
  const size = getNodeSize(node);
  const width = size.w - 36;
  root.position.set(-width / 2, -size.h / 2 + 80);
  root.addChild(new Graphics().roundRect(0, -13, width, 26, 5).fill(0x422b3a));
  const rows = Array.from({ length: 4 }, (_, index) => {
    const name = label('', 12, index ? 0xf3f5f7 : WORKSHOP_ACCENT.accent);
    const count = index ? nodeProgressLabel('') : centerStatusLabel();
    const rate = index ? nodeProgressLabel('') : centerStatusLabel();
    name.anchor.set(0, .5);
    count.anchor.set(1, .5);
    rate.anchor.set(1, .5);
    name.position.set(5, index * 23);
    count.position.set(width - 80, name.y);
    rate.position.set(width - 5, name.y);
    root.addChild(name, count, rate);
    return { name, count, rate };
  });
  const note = centerStatusLabel();
  note.anchor.set(.5);
  root.addChild(note);

  function update(counter: WorkshopCounter, now: number, scale: number) {
    const readings = workshopReadings(counter, now);
    function fit(text: Text, value: string, available: number, truncate = false) {
      text.text = value;
      text.scale.set(scale);
      // Keep names legible at high counts. The inspector always shows the full name.
      if (truncate && text.width > available * 1.5) {
        const length = Math.floor(value.length * available / text.width);
        text.text = value.slice(0, length).trimEnd() + '…';
      }
      if (text.width > available) text.scale.set(scale * available / text.width);
    }
    rows.forEach(({ name, count, rate }, i) => {
      const row = readings[i - 1];
      const ap = row && BOT_STRENGTH[row.item];
      const displayName = ap ? `Bot ${ap} AP` : row?.name;
      const total = row && row.count >= 100000 ? compactTotal.format(row.count) : String(row?.count ?? '');
      fit(count, i ? total : 'Qty', 48);
      fit(rate, i ? row?.rate ?? '' : 'Items/min', 68);
      fit(name, i ? displayName ?? '' : 'Item', count.x - count.width - 12, true);
    });
    note.position.set(width / 2, readings.length ? 93 : 49);
    const extra = readings.length - (rows.length - 1);
    const estimate = workshopEstimate(counter, now);
    const overflow = extra > 0 ? '+' + extra + ' more' : '';
    const status = estimate || (readings.length ? '' : 'Waiting for deliveries');
    fit(note, [status, overflow].filter(Boolean).join(' · '), width);
  }
  return { root, update };
}
