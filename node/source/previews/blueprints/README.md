# Blueprint Workshop preview

From the project root, run `npm run dev -- --port 5269` and open [Blueprint Workshop](http://127.0.0.1:5269/previews/blueprints/).

The workshop starts with a running Automata Core example. Follow Copper Wire and Iron Plate into Circuit A, then Brick and Circuit A into the second Assembler. Click a machine to choose a recipe. Drag between sockets to wire. Box-select a subset or clear the selection to save every eligible machine. The spare parts have agreed to stay behind.

- **Save blueprint** previews the selected line without test equipment. **Place in factory** switches to a separate Home field. Move the ghost to a clear area, click and wire the gold-ringed sockets yourself. Escape cancels placement.
- **Blueprints** provides separate factory and personal lists. Copy between them, share one design as a `NODEBP1` code or preview a pasted code before importing. Names get a numeric suffix on conflict.
- **Pause test factory while here** suspends the demo factory while the workshop is open. The workshop's own Pause button controls the visible simulation. Both fields restart on page reload. Only the two local preview libraries and pause preference persist on this origin.

## Scope

This isolated prototype uses GameEngine, PixiPlayfield, ordinary template placement, Dev Source input inference and Storage inlets emptied by the workshop. Both engines have autosave disabled. The fixture supplies a subset of machines and recipes through Automata. Its local demo libraries stay separate from [campaign blueprints](../../docs/systems/controls-and-factory-layouts.md#groups-and-templates). The game accepts compatible preview codes. The prototype only understands its original subset.

Run `npx tsc -p previews/blueprints` and `npx vitest run previews/blueprints/model.test.ts`. See [the test cases](model.test.ts), [model](model.ts) and [interface](main.tsx).
