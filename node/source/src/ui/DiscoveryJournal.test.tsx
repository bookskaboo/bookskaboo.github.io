import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { GameEvent } from '../domain/types';
import { createInitialState } from '../simulation/engine';
import { DiscoveryJournal } from './DiscoveryJournal';

it('shows a single Splitter row in All and preserves related node and project names', () => {
  const game = createInitialState(100);
  game.research.unlocked = ['splitter', 'suppressionBot'];
  game.research.completed = [...game.research.unlocked];
  game.researchLog = game.research.completed.map(projectId => ({
    id: projectId, type: 'ResearchCompleted', projectId, message: 'Unlocked', at: 5, elapsedMs: 6000,
  }));
  const html = renderToStaticMarkup(<DiscoveryJournal game={game} onClose={() => {}} onOpen={() => {}} />);
  expect(html.match(/<h3>Splitter<\/h3>/g)).toHaveLength(1);
  expect(html).toContain('<h3>Bot Plant</h3>');
  expect(html).toContain('<h3>Suppression Bot</h3>');
  expect(html).toContain('Automatic discovery');
});

it('renders discoveries, research, and achievements newest first, with untimed entries last', () => {
  const game = createInitialState(301);
  game.research.unlocked = ['kiln'];
  game.research.completed = ['exploration', 'assembler'];
  game.discoveryTimes = { kiln: 18002 };
  game.achievements = ['oops'];
  game.achievementTimes = { oops: 12344 };
  const exploration: GameEvent = {
    id: 'explored', type: 'ResearchCompleted', projectId: 'exploration', message: 'Exploration completed.',
    at: 20000, elapsedMs: 12341,
  };
  game.researchLog = [exploration];
  game.events = [exploration];

  const html = renderToStaticMarkup(<DiscoveryJournal game={game} onClose={() => {}} onOpen={() => {}} />);
  const titles = [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(match => match[1]);
  expect(titles.slice(0, 3)).toEqual(['Kiln', 'Oops.', 'Exploration']);
  expect(titles.filter(title => title === 'Exploration')).toHaveLength(1);
  expect(titles.at(-1)).toBe('Assembler');
  expect(html.match(/>0:12\.34<\/time>/g)).toHaveLength(2);
  expect(html).toContain('Time not recorded');
});
