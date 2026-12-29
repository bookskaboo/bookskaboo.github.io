import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createInitialState, GameEngine } from '../simulation/engine';
import { NodeInspector } from './NodeInspector';

it('switches from the installed Motor fraction to the actual deposit reserve', () => {
  const game = createInitialState(137);
  game.sectors['5,5'].nodes = [];
  game.research.completed.push('miningDrill');
  game.research.unlocked.push('miningDrill');
  const engine = new GameEngine(game, {autosave:false});
  const id = engine.placeNode('miningDrill', 600, 600);
  const node = engine.getSector().nodes.find(n=>n.id===id)!;
  const noop = () => {};
  const panel = () => renderToStaticMarkup(<NodeInspector game={game} engine={engine} node={node}
    onClose={noop} onConfigureRecipe={noop} onOpenResearch={noop} onDelete={noop}/>);
  node.constructionMs = 0;
  node.miningProgress = 19;
  node.input.motor = 1;
  expect(panel()).toContain('95%');
  for (let i = 0; i < 12; i++) engine.tick(100);
  expect(node.kind).toBe('iron');
  expect(panel()).toContain('100%');
  node.resourceRemaining = 730;
  expect(panel()).toContain('73%');
});
