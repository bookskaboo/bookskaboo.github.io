import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createInitialState } from '../../simulation/engine';
import { BuildPanel } from './BuildPanel';

it('lists the unlocked Mining Drill in Production after removing the Extraction tab', () => {
  const game = createInitialState(1);
  game.research.unlocked.push('miningDrill');
  const html = renderToStaticMarkup(<BuildPanel game={game} category="Production" showAllNodes={false}
    canBuild={() => true} setCategory={() => {}} onChoose={() => {}} onClose={() => {}} />);

  expect(html).toContain('class="active">Production</button>');
  expect(html).toContain('data-build-kind="miningDrill"');
  expect(html).not.toContain('>Extraction</button>');
});

it('names the research behind locked cards and distinguishes them from build actions', () => {
  const html = renderToStaticMarkup(<BuildPanel game={createInitialState(1)} category="All" showAllNodes
    canBuild={() => true} setCategory={() => {}} onChoose={() => {}} onClose={() => {}} />);
  expect(html).toContain('<small>Research required: Mining Drill</small>');
  expect(html).not.toContain('Research required: miningDrill');
  expect(html).toContain('<em>Locked</em>');
  expect(html).toContain('<em>Build</em>');
});

it('keeps Filters out of the starting Build menu and lists them with Waste Handling', () => {
  const game = createInitialState(1);
  const render = () => renderToStaticMarkup(<BuildPanel game={game} category="All" showAllNodes={false}
    canBuild={() => true} setCategory={() => {}} onChoose={() => {}} onClose={() => {}} />);
  expect(render()).not.toContain('data-build-kind="filter"');
  game.research.completed.push('precisionControl', 'sortingTools');
  game.research.unlocked.push('precisionControl', 'sortingTools');
  expect(render()).toContain('data-build-kind="filter"');
});
