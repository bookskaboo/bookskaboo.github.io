import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

// In-memory storage: this review never reads or writes campaign slots or browser drafts.
const storage = new Map<string, string>();
Object.defineProperty(window, 'localStorage', { configurable: true, value: {
  getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, String(value)),
  removeItem: (key: string) => storage.delete(key), clear: () => storage.clear(), key: (index: number) => [...storage.keys()][index] ?? null,
  get length() { return storage.size; },
} });
const { createInitialState, GameEngine } = await import('../../src/simulation/engine');
const { emptyMod } = await import('../../src/mods/modTypes');
const { ModsModal } = await import('../../src/ui/ModsModal');
await import('../../src/styles.css');

const engine = new GameEngine(createInitialState(82), { autosave: false });
const sample = emptyMod(); sample.name = 'Terrain workshop';
sample.resources.wood = { name: 'Timber' };
sample.recipes.charcoal = { inputs: { wood: 2 }, recovery: true };
sample.rules.roadTransferMs = 5000;
sample.profiles = { connections: { selected: 'mod-fast', entries: {
  'mod-fast': { name: 'Fast Roads', rules: { roadTransferMs: 2000 } },
  'mod-later': { name: 'Later experiment', rules: { roadTransferMs: 10000 } },
} } };
storage.set('nodefactory.mod-draft.v1', JSON.stringify(sample));

function App() {
  const [open, setOpen] = useState(true), [, setVersion] = useState(0);
  useEffect(() => engine.subscribe(() => setVersion(version => version + 1)), []);
  return <main className="game-shell">
    <header style={{ padding: 16 }}><button onClick={() => setOpen(true)}>Reopen Mods</button><p>Isolated Mods review · paused · in-memory storage</p></header>
    {open && <ModsModal game={engine.getState()} engine={engine} onClose={() => setOpen(false)} />}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
