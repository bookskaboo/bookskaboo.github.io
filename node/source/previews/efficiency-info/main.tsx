import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import './style.css';
import { createInitialState, GameEngine } from '../../src/simulation/engine';
import { getResearchProject } from '../../src/content/research';
import { RECIPES } from '../../src/content/recipes';
import type { MachineNode } from '../../src/domain/types';
import { ResearchCard } from '../../src/ui/ResearchCard';
import { ResearchProjectDetail } from '../../src/ui/ResearchProjectDetail';
import { NodeRecipePicker } from '../../src/ui/NodeRecipePicker';
import { NodeInspector } from '../../src/ui/NodeInspector';
import { RecipesPanel } from '../../src/ui/RecipesPanel';
import { UiTooltipLayer } from '../../src/ui/components/UiTooltipLayer';

const noop = () => {};
const project = (id: string) => getResearchProject(id)!;
const machine = (kind: MachineNode['kind'], id: string, recipeId?: string): MachineNode => ({
  id, kind, name: kind, x: 1000, y: 1000, rotation: 0, recipeId,
  input: {}, output: {}, progressMs: 0, cycleMs: 5000, constructedAt: 0, constructionMs: 0,
});

function setup() {
  const state = createInitialState(504);
  state.paused = true;
  state.preferences.musicMuted = true;
  state.preferences.effectsMuted = true;
  state.research.completed = ['joint', 'kiln', 'smelter', 'refiner', 'researchCenter', 'basicCore', 'automataCore', 'hydroCore', 'refiner3', 'researchCenter2', 'fluidLink4', 'treePlanter5'];
  state.research.unlocked.push('refiner', 'researchCenter');
  const refiner = machine('refiner', 'qa-refiner', 'iron-gear');
  const lab = machine('researchCenter', 'qa-lab');
  lab.x = 2000;
  lab.input = Object.fromEntries(Object.keys(project('refiner4').costs).map(item => [item, 1]));
  state.sectors[state.activeSectorId].nodes = [refiner, lab];
  state.sectors[state.activeSectorId].connections = [];
  state.research.projectContributions = { refiner4: Object.fromEntries(Object.entries(project('refiner4').costs).map(([item, count]) => [item, count! - 1])) };
  return new GameEngine(state, { autosave: false });
}

function App() {
  const [engine] = useState(setup);
  const [, refresh] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  useEffect(() => engine.subscribe(() => refresh(revision => revision + 1)), [engine]);
  useEffect(() => { engine.startRealtimeClock(); const timer = setInterval(() => engine.tickRealtime(), 100); return () => { clearInterval(timer); engine.stopRealtimeClock(); }; }, [engine]);
  const game = engine.getState();
  const node = engine.getSector().nodes.find(node => node.id === 'qa-refiner')!;
  const finish = () => {
    engine.queueResearch('refiner4');
    if (engine.getState().paused) engine.togglePause();
  };
  const complete = game.research.completed.includes('refiner4');
  return <main className="qa-workbench">
    <header><h1>Upgrade and crafting-time checks</h1><p>Isolated, developer-stocked actual-component fixture. No audio playback or browser-save writes. Research uses the real engine clock.</p></header>
    <nav aria-label="Author controls"><button onClick={finish} disabled={complete}>Run the remaining real research payment</button><button onClick={() => setShowGuide(true)}>Open actual recipe guide</button></nav>
    <p role="status">{complete ? 'Research complete: Refiner cycle is now 2.25 seconds.' : 'Before payment: Refiner cycle is 2.55 seconds.'}</p>
    <section aria-label="Upgrade comparisons"><h2>Actual owned rank → inspected target</h2>
      <div className="qa-cards">{['researchCenter3', 'refiner4', 'fluidLink5', 'treePlanter6'].map(id => <ResearchCard key={id} project={project(id)} game={game} filters={[]} disabled={false} expanded={false} tutorialChoice={false} onToggle={noop} />)}</div>
    </section>
    <section className="qa-detail" aria-label="Actual selected project"><ResearchProjectDetail project={project('researchCenter3')} game={game} engine={engine} onPrerequisite={noop} onOpenRecipe={noop}/></section>
    <div className="qa-columns"><section className="qa-pane" aria-label="Actual recipe picker"><NodeRecipePicker game={game} engine={engine} node={node} skipWarnings={false} onSkipWarnings={noop} onClose={noop} persistView={false}/></section>
    <section className="qa-pane" aria-label="Actual node inspector"><NodeInspector game={game} engine={engine} node={node} onClose={noop} onConfigureRecipe={noop} onOpenResearch={noop} onDelete={noop}/></section></div>
    <section aria-label="Fractional seconds source"><p>Base Charcoal duration: {RECIPES.charcoal.cycleMs} ms. This author fixture does not alter recipes, research bills, efficiency factors or payment-cycle rules.</p></section>
    {showGuide && <RecipesPanel game={game} initialNode="refiner" onClose={() => setShowGuide(false)}/>}
    <UiTooltipLayer/>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
