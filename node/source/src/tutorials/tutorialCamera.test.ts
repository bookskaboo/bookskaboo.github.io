import { describe, expect, it } from 'vitest';
import { getNodeSize } from '../domain/nodeGeometry';
import { practiceBranch, tutorialCamera } from './tutorialCamera';
import { deliveryPrompt, lessonCopy } from './tutorialDialogue';
import { EXPANSION_OUTPOST, PRODUCTION_TARGETS, TARGETS } from './tutorialDefinitions';
import { tutorialPlacementTarget } from './tutorialPlacement';
import { createTutorialState, tutorialNode } from './tutorialState';

const desktop = { width: 1280, height: 800, top: 95 };
const phone = { width: 360, height: 640, top: 110 };
const side = { right: 335, bottom: 697, reserve: 0 };
const below = { right: 352, bottom: 525, reserve: 196 };

describe('guided practice framing', () => {
  it.each([[desktop, side], [phone, below]])('leaves both Carts and the shared input clear at %o', (view, card) => {
    const game = createTutorialState('expansion');
    const sector = game.sectors[game.activeSectorId];
    sector.nodes.push(tutorialNode('woodenChest', 'expansion-plates-cart', 450, 690),
      tutorialNode('expeditionCenter', 'expansion-center', 1100, 350));
    const frame = tutorialCamera('expansion', game, view, card);
    for (const node of sector.nodes) {
      const { w, h } = getNodeSize(node);
      expect(frame.x + (node.x - w / 2) * frame.zoom).toBeGreaterThan(card.reserve ? 0 : card.right);
      expect(frame.x + (node.x + w / 2) * frame.zoom).toBeLessThan(view.width);
      expect(frame.y + (node.y - h / 2) * frame.zoom - 30).toBeGreaterThan(view.top);
      expect(frame.y + (node.y + h / 2) * frame.zoom).toBeLessThan(card.bottom - card.reserve);
    }
  });

  it('keeps the east Road target onscreen before a Road exists', () => {
    const game = createTutorialState('expansion');
    game.activeSectorId = EXPANSION_OUTPOST;
    const frame = tutorialCamera('expansion', game, phone, below);
    const road = tutorialPlacementTarget('expansion-road-place', game)!;
    expect(frame.x + (road.x + getNodeSize(road).w / 2) * frame.zoom).toBeLessThan(phone.width);
  });

  it('keeps the first Extractor visible and the two Copper port rings apart on phones', () => {
    const game = createTutorialState('basic');
    const opening = practiceBranch('basic', 'build-open', phone.width);
    expect(opening).toBe('build-place');
    expect(practiceBranch('basic', 'connect-resource', phone.width)).toBe(opening);
    expect(practiceBranch('basic', 'connect-resource', desktop.width)).toBeUndefined();
    const first = tutorialCamera('basic', game, phone, below, opening);
    expect(first.zoom).toBeGreaterThan(.4);
    expect(first.x + TARGETS.extractor.x * first.zoom).toBeLessThan(phone.width);
    const sector = game.sectors[game.activeSectorId];
    sector.nodes.push(tutorialNode('extractor', 'wood', TARGETS.extractor.x, TARGETS.extractor.y));
    sector.connections.push({ id: 'wood-route', from: 'tutorial-forest', to: 'wood', fromPort: 0, toPort: 0, createdAt: 0 });
    const frame = tutorialCamera('basic', game, phone, below, 'mine-copper');
    const ore = sector.nodes.find(n => n.kind === 'copper')!;
    const gap = PRODUCTION_TARGETS.copperExtractor.x - getNodeSize({ kind: 'extractor' }).w / 2 - ore.x - getNodeSize(ore).w / 2;
    expect(gap * frame.zoom).toBeGreaterThan(28);
  });
});

it('distinguishes moving a Joint from starting a cable and explains production waits', () => {
  expect(lessonCopy('logistics-joint-insert').instruction).toContain('six-dot grip');
  expect(deliveryPrompt('make-plates', false)).toBeUndefined();
  expect(deliveryPrompt('make-plates', true)).toContain('Wait for the Smelter');
  expect(deliveryPrompt('make-core', true)).toContain('two Copper Gears');
});
