# Recipe production maintenance verification

Scope: NODE-0879. Recipe work has one focused owner in `src/simulation/recipeProduction.ts`. Shared stock totals, production counters and Refiner milestones reduce repeated bookkeeping. Expanded statements and comments expose payment, reservation, random-roll and overflow boundaries. Engine dispatch/events and the progression compatibility export remain supported.

This is a maintenance change with no intended recipe, balance, save-format or player-interface changes. Simple payment on completion and committed payment at start remain distinct. No performance improvement is claimed.

## Evidence

- `original-bundle/engine.mjs` is the engine/catalog comparison bundle frozen before runtime edits. `engine.ts`, `progression.ts` and `source-hashes.json` retain the original changed source files and their SHA-256 values. `bundle.mjs original` refuses to overwrite that directory.
- Six `src/simulation/recipeProduction.test.ts` regressions passed before extraction (`baseline-tests.log`) and afterward. They check simple payment/exact capacity, advanced payment and save-file round trip, maximum chance reservation and retained rolls, ordered oversized Doubler output, paid work through Undo, and Reclaimer water/timing.
- `node outputs/production-maintenance-2026-12-02/bundle.mjs candidate` rebuilds the current comparison bundle. `node outputs/production-maintenance-2026-12-02/compare.mjs` compares it with the frozen original and writes `comparison.json`.
- The comparison covers 427 scenarios, 21,969 complete-state digests and 20,643 publication digests. All match. Cases include the nine production recipe groups with supplied, missing-input and blocked stock, Doubler recipes, paid-work replacement/Undo, chance outputs and mod capacity/timing.

The comparison uses synthetic stocked factories, fixed time/IDs and ordinary capped simulation steps. For valid ordinary/mod fixtures, serialized snapshots pass through save normalization. Hand-placed landmark fixtures lack a generated-world allocation, so their lifecycle comparison exercises engine snapshot replacement directly; it does not claim file validation for those synthetic layouts. Existing landmark suites retain their separate generated-world/save coverage. This is not normal-play balance, browser interaction, performance or live-publication evidence.

Fresh full-suite results: 2,582 tests pass and one existing test is skipped (250 passing files and one skipped file). TypeScript and the isolated production build pass. Vite reports a large-chunk advisory; this change makes no bundle-size claim. Six catalogs regenerate and the freshness/link check passes for 41 documentation files. The NODE-0879 changelog entry and supporting logs retain these results. The local working source has no Git metadata; the frozen bundle/source files provide a bounded before/after comparison, rather than a repository-wide checkpoint.

## Browser verification

NODE-0880 records the requested browser follow-up against the frozen production build at `http://127.0.0.1:4187/`. [Verification results](browser/verification.json), [served-build SHA-256 identity](browser/build-identity.json), exported reports and screenshots are retained in `browser/`. The observed `/assets/index-BlZ1_NM2.js` belongs to this build; served HTML and all ten emitted JavaScript/CSS assets match local hashes, and relevant source/test hashes still match the original/candidate comparison record.

| Browser check | Observed result |
| --- | --- |
| Normal resource/recipe work | Forest/Copper were wired to the starting Extractors. Earned Kiln/Smelter access; actual Charcoal production reached three. |
| Simple output backpressure | Kiln reached five Charcoal at 50.489 seconds of game time and still held five at 61.765 seconds with progress zero. |
| Downstream restart | Ordinary cable drags supplied Copper and Charcoal to a Copper Smelter. At 78.032 seconds, gross production was nine Charcoal and two Copper Plates. |
| Advanced paid work/capacity | Using the game's explicit developer controls for access and input supply, a Hydro Plant retained a paid two-Coolant batch. It completed two batches, held four Coolant, and declined to start another because six would exceed capacity five. |
| Actual manual Save / Load | Save slots 1 and 2 were initially empty on this isolated origin. Slot 1 retains the normal checkpoint; slot 2 retains the partial advanced batch. After completion, loading slot 2 restored the exact Hydro Plant node, including input stock, resolved outputs and 1,014.3 ms of progress. |
| Decommission / Undo | Normal decommission removed the Hydro Plant and its two input cables. Ctrl+Z restored the exact node and connection records, with unchanged production totals. |
| Continued production | Resume completed the restored batch. Final current-snapshot gross totals were 12 Charcoal, four Copper Plates and two Coolant at 80.690 seconds. This clock follows the loaded/undone snapshot, rather than cumulative session time. |
| Audio and errors | Both Music and Sound effects were explicitly muted when requested and retained through load/Undo. No warning/error entries were captured by the browser log API. |

All actions used the normal game UI, cable dragging and normal simulation clock. The advanced phase used **Unlock all nodes**, **Unlock all research** and **Dev Source**; it is synthetic functional verification, not earned progression or balance evidence. Earlier waiting windows were 6.5 seconds for extraction, 14 for initial Charcoal, 12 plus 11 for capacity checks and 16 for smelting; advanced waits were 0.65, 4.5 and 1.4 seconds. UI/setup/inspection time was additional, with the game paused between checks. Exported reports retain seed 540162040, resource reserves, gross extraction/production and exact game times.

No campaign saves on other origins were accessed. The temporary test tab was paused and closed. Browser testing did not repeat chance-output/mod, Doubler or Reclaimer scenarios; their coverage remains the separate automated evidence above. This does not establish full-campaign balance, performance or live publication.
