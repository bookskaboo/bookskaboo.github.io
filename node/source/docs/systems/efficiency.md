# Efficiency

[System index](README.md) · [Rank and multiplier catalog](catalogs/efficiency.md)

Applied [Mods](mods.md) can replace an existing machine-efficiency rank’s cycle factor and attach completed research effects to node processing and input/output capacities. Effects multiply cycle time per earned rank, with bounded totals; capacity values are absolute and later declarations take precedence. Rank caps prevent new payments while retaining earned ranks. Research descriptions remain authored text. Unmodded formulas and fixed landmark timing below remain unchanged.

Machine efficiency belongs to node families. The highest completed rank replaces the family's earlier multiplier. It shortens processing time without reducing recipe ingredients or stacking with the earlier ranks.

## Rank model

Ranks use the seven Core tiers. Families begin at different tiers: Research Center at Simple; Extractor, Kiln and Smelter at Basic; Refiner, Assembler, Fabricator and Bot Plant at Automata; Hydro Plant, Pump, Tree Planter and Recycler at Hydro; Synthesizer at Shiny. Each family continues through Final.

For a family beginning at tier `start`, there are `8 - start` ranks. The cycle multiplier for zero-based rank index `i` is `(100 - 5 × round(13 × (i + 1) / rankCount)) / 100`. Every family ends at 0.35. IDs retain numeric suffixes such as `smelter2` so saved completions keep their identity.

The Research Center's seven multipliers are 0.90, 0.80, 0.70, 0.65, 0.55, 0.45 and 0.35, producing intervals of 4.5, 4, 3.5, 3.25, 2.75, 2.25 and 1.75 seconds. Processing occurs on simulation updates, so observed completion can include tick rounding.

## Throughput and exceptions

[Landmarks](landmarks.md) provide per-instance exceptions: Rapid machines always use 0.10 base recipe time and Reclaimer 0.25 base Recycler time, without ordinary speed-research stacking. Tri Extractors use ordinary Extractor upgrades on their shared five-second base cycle. Normal Doublers use their fixed family's ordinary upgrades. Unknown Device always processes for five seconds, without speed modifiers. Renderer progress and recipe-picker timings use these same instance rules.

Ideal throughput scales by `1 / multiplier` only while fully supplied and unblocked. Additional machine capacity can expose an upstream shortage, output congestion or Road limit. Pump Water draw uses `round(4 / multiplier)` per second. New-world Lake Intake limits also rise from two to three with fluidLink5 and four with fluidLink6 (or its later rank); legacy Lakes retain two. Tree Planter upgrades speed credit emission, and the designated capacity rank also raises its output buffer.

Recipe alternatives use the machine's multiplier. Recovery does not receive a separate stacking efficiency factor. Vehicle upgrades, Road payload research, storage limits, mineral regeneration and area expansion have separate rules.

## Upgrade comparisons and displayed times

Unmodded Node upgrade hover/focus descriptions compare the selected rank against the family's actual highest completed rank. Research Centers show payment-cycle seconds; Extractors show extraction-cycle seconds; uniform recipe families show cycle seconds. Families with different recipe durations show the incremental percentage reduction from the current rank and a named unlocked recipe example. The example is not a universal recipe duration. Scope is explicit, supply/output constraints remain visible, and ingredient bills and Core costs are unchanged. Historical/completed ranks retain their catalog description rather than advertising a downgrade. Applied mods keep their authored descriptions. The generated research catalog retains cumulative effects from base as a static reference.

Pump comparisons use rounded Water draw and include a two/three/four intake-cap increase only when the saved world's rules actually grant it. Tree Planter comparisons show growth-unit intervals and the capacity rank's buffer/transfer increase. These are one effect paragraph, with no additional behavior paragraph.

The node recipe picker, recipe-guide cards and hover text use current completed upgrades and seconds rounded to hundredths, with at most two decimal places and no unnecessary trailing zeros. The inspector also shows the active recipe's current crafting time per batch, including a committed batch or automatic Bot Plant build. Fixed Rapid/Reclaimer timing remains independent of ordinary research; Doublers retain their ordinary family timing. Waiting, blocking and simulation tick rounding can lengthen observed delivery. Catalog base recipe times are not rewritten on research completion.

Presentation: [upgrade comparisons](../../src/ui/efficiencyUpgradeDescription.ts), [node recipe timing](../../src/ui/recipeGuide.ts), [formatting](../../src/ui/recipePresentation.ts), [UI/payment regression](../../src/ui/efficiencyPresentation.test.tsx).

## Implementation and checks

[Family definitions and formula](../../src/content/machineEfficiency.ts), [multiplier lookup](../../src/content/efficiency.ts), [generated research](../../src/content/research.ts), [save migration](../../src/simulation/machineEfficiencyMigration.ts).

Coverage: [family definitions](../../src/content/machineEfficiency.test.ts), [simulation](../../src/simulation/engine.efficiency.test.ts), [migration](../../src/simulation/machineEfficiencyMigration.test.ts). Update the generated [efficiency](catalogs/efficiency.md) and [research](catalogs/research.md) catalogs after changing ranks.

The isolated [Upgrades prototype](../../previews/status-page/README.md) lists only the lowest available or active rank per machine family in Node upgrades. It chooses that rank before applying search, hides future/completed ranks and advances after completion when the next rank becomes eligible. Research Center remains a separate Research family; Extractors and Lake Intakes retain Production classification. The main Research screen and saved rank IDs are unchanged.

Queued research uses these same rank-adjusted Center intervals. A completed queued Research Center rank affects the following project's cycles. Research pause freezes partial research cycle time and suppresses active-cycle status; it does not change the stored rank, multiplier or other machine processing.
