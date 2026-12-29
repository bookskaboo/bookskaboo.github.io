import { clampFieldCamera, type FieldViewport } from '../domain/camera';
import { getNodeSize } from '../domain/nodeGeometry';
import type { GameState, NodeKind } from '../domain/types';
import { getWorldFieldSize } from '../simulation/worldGeneration';
import { EXPANSION_OUTPOST, PRODUCTION_TARGETS, TARGETS, type TutorialKind, type TutorialStage } from './tutorialDefinitions';
import { tutorialPlacementTarget } from './tutorialPlacement';

export function practiceBranch(kind: TutorialKind | undefined, stage: TutorialStage, width: number) {
  if (kind !== 'basic' || width > 720) return;
  switch (stage) {
    case 'build-open': case 'build-explain': case 'build-place': case 'connect-resource':
    case 'research-open': case 'research-explain': return 'build-place';
    case 'make-charcoal': case 'mine-copper': case 'make-plates': case 'make-gears':
    case 'make-core': case 'build-lab': case 'deliver-core': return stage;
  }
}

// On a narrow screen, show the current supply branch instead of shrinking the entire chain.
function branchNodes(game: GameState, stage: TutorialStage) {
  const { nodes, connections } = game.sectors[game.activeSectorId];
  const woodId = connections.find(c => c.from === 'tutorial-forest')?.to;
  switch (stage) {
    case 'build-place': return nodes.filter(n => n.kind === 'forest' || n.kind === 'extractor');
    case 'make-charcoal': return nodes.filter(n => n.id === woodId || n.kind === 'kiln');
    case 'mine-copper': return nodes.filter(n => n.kind === 'copper' || (n.kind === 'extractor' && n.id !== woodId));
    case 'make-plates': return nodes.filter(n => n.kind === 'smelter' || n.kind === 'kiln' || (n.kind === 'extractor' && n.id !== woodId));
    case 'make-gears': return nodes.filter(n => n.kind === 'smelter' || n.kind === 'refiner');
    case 'make-core': return nodes.filter(n => n.kind === 'refiner');
    case 'build-lab':
    case 'deliver-core': return nodes.filter(n => n.recipeId === 'simple-core' || n.kind === 'researchCenter');
    default: return nodes;
  }
}

/** Frame each practice board once, leaving manual zoom and pan alone between board changes. */
export function tutorialCamera(kind: TutorialKind, game: GameState, view: FieldViewport, card: { right: number; bottom: number; reserve: number }, branch?: TutorialStage) {
  const sector = game.sectors[game.activeSectorId];
  const nodes = branch ? branchNodes(game, branch) : sector.nodes;
  const boxes = nodes.map(n => ({ x: n.x, y: n.y, ...getNodeSize(n) }));
  function include(kind: NodeKind, point: { x: number; y: number }) {
    boxes.push({ ...point, ...getNodeSize({ kind }) });
  }
  let maxZoom = .65;
  if (branch) {
    const target = tutorialPlacementTarget(branch, game);
    if (target) include(target.kind, target);
  } else if (kind === 'basic') {
    include('extractor', TARGETS.extractor);
    if (sector.nodes.some(n => n.kind === 'extractor')) {
      maxZoom = .5;
      include('researchCenter', PRODUCTION_TARGETS.researchCenter);
      include('kiln', PRODUCTION_TARGETS.kiln);
    }
  } else if (kind === 'expansion') {
    maxZoom = .5;
    if (sector.id === EXPANSION_OUTPOST) include('road', tutorialPlacementTarget('expansion-road-place', game)!);
  } else if (kind === 'control-groups') {
    for (const box of [...boxes]) include('extractor', { x: box.x + 240, y: box.y + 160 });
  } else if (kind === 'logistics') {
    maxZoom = .55;
    include('joint', { x: 680, y: 650 });
  }
  // Restart may replace the board one render before the guide publishes its first step.
  if (!boxes.length) return sector.camera;
  const minX = Math.min(...boxes.map(b => b.x - b.w / 2));
  const maxX = Math.max(...boxes.map(b => b.x + b.w / 2));
  const minY = Math.min(...boxes.map(b => b.y - b.h / 2));
  const maxY = Math.max(...boxes.map(b => b.y + b.h / 2));
  // At phone widths the card spans the bottom. Leave space above nodes for cable prompts.
  const stacked = card.reserve > 0;
  const left = stacked ? 22 : card.right + 22;
  const right = view.width - 22;
  const top = view.top + 35;
  const bottom = card.bottom - card.reserve - 32;
  const zoom = Math.max(.15, Math.min(maxZoom, (right - left) / (maxX - minX), (bottom - top) / (maxY - minY)));
  return clampFieldCamera({
    x: (left + right - (minX + maxX) * zoom) / 2,
    y: (top + bottom - (minY + maxY) * zoom) / 2,
    zoom,
  }, getWorldFieldSize(game), view);
}
