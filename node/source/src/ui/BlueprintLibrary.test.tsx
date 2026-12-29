import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createInitialState, GameEngine } from '../simulation/engine';
import { captureDesign } from '../simulation/blueprints';
import { LayoutPreview } from './BlueprintLibrary';
import { FactoryTemplates } from './FactoryTemplates';

it('shows player-facing open sockets and the shared selection tooltip', () => {
  const game = createInitialState(137);
  game.sectors['5,5'].nodes = [];
  game.research.completed.push('exploration','road');
  game.research.unlocked.push('exploration','road');
  const engine = new GameEngine(game, { autosave: false });
  const cart = engine.placeNode('woodenChest', 600, 600)!;
  const plan = captureDesign(engine.getSector(), [cart], 'Supply cart');
  const preview = renderToStaticMarkup(<LayoutPreview game={game} plan={plan}/>);
  expect(preview).toContain('1 node · 0 cables');
  expect(preview).toContain('Inputs · Any item');
  expect(preview).toContain('Outputs · Any item');
  expect(preview).not.toContain('ANY');
  const launcher = renderToStaticMarkup(<FactoryTemplates engine={engine} selectedIds={[]} onPaste={()=>{}}/>);
  expect(launcher).toContain('data-tooltip-detail="Select nodes on the field first."');
});
