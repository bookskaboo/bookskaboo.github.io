# Sustainability and recovery

[System index](README.md)

Applied [Mods](mods.md) can tune Planter bills/growth yields, Drill bills/new deposit yields, terrain reserve/refill factors and guarded settlement refill. Already paid Planter credit, completed deposits, existing caps and paid hole costs are retained. Bot AP changes apply to existing/future stock in original saved buckets. These optional data overrides do not change the unmodded sustainability rules below.

Expansion exposes finite mineral reserves and renewable Wood. Regeneration, Tree Planters, Mining Drills, tribute and defeated Golems offer different ways to sustain supply. Automatic recovery addresses demonstrated progression shortages.

## Forests and growth

New-game [ground terrain](map-nodes-and-exploration.md#ground-terrain-for-new-games) adjusts starting stock and lasting reserve maximum: Grassland Forest 100%, Desert 10%, Rocky 50%; Badlands has no Forest spawn. Desert natural regeneration is 10% of normal (one Wood per 300 seconds before research/mods); Grassland and Rocky use the normal rate. Existing worlds keep previous stock, caps and rates, including future exploration.

At the normal terrain rate, a Forest naturally restores one Wood reserve unit every 30 seconds while below its capacity. Extractors remove stock from that reserve. Tree Planter research adds the Forest Growth inlet.

A Tree Planter consumes ten Wood, one Iron Plate and one Stone to fund 100 growth units. It emits four units per second before efficiency upgrades. The base growth output buffer is five; the designated forestry capacity rank raises it to twenty. Connected growth restores Forest stock up to its terrain-adjusted capacity; terrain does not change paid growth costs or output. The same dedicated material can supply Elder Grove directly.

Post-victory Resource Regeneration adds the original regeneration rate again per completion, so Forest period becomes `forestRegenMs / ((1 + rank) × terrainRate)` ms; the default mod baseline is 30,000 ms and the legacy terrain rate is one. Growth restores reserves; it does not bypass Extractors to create ordinary Wood in a factory buffer.

## Minerals

Without mineral regeneration, depleted mineral nodes normally convert to Deep Holes and lose their old reserve role. Base-game pre-Exploration reserves are retained for starting recovery. Mineral Regeneration lets surviving mineral reserves refill at one unit per 30 seconds; its second upgrade uses 15 seconds. Repeatable mineral rate ranks divide the period by `1 + 0.2 × ranks`, and post-victory Resource Regeneration divides it again by `1 + rank`.

A Mining Drill consumes one Motor per base second until twenty have been consumed, then becomes a 1,000-unit deposit of the selected Iron, Copper or Stone. Mythril is not an accepted Drill target. A defeated mineral Golem becomes an infinite reserve of its mineral. Both still require extraction. Legacy Tribute instead outputs ordinary material stock directly. New-world camps guard finite, capped deposits that refill without regeneration research while fully suppressed. Their camp-specific base rates use all existing mineral regeneration multipliers, never collapse when empty and pause without losing stock or fractional credit when suppression lapses. The first actual Dwarven deposit extraction unlocks Mythril Refining.

New Mining Drills placed through duplication, clipboard layouts or factory templates start with no paid Motors or partial-cycle time. The selected mineral is retained; the original Drill keeps its earned progress. This also applies when placing templates saved before this protection. See [factory layouts](controls-and-factory-layouts.md#groups-and-templates) and [Drill copy regressions](../../src/simulation/factoryTemplateRuntime.test.ts).

## Progression recovery

Recovery calculations compare available stocks, reserves, recipe alternatives, research access and relevant acquisition options. Ordinary slow or disconnected production is not enough to establish a shortage. Locked guarded reserves are excluded from collectable stock; automatic expansion recovery follows grid routes without treating neighboring Deep Holes as exploration barriers. Checks exclude training, modded games and worlds using Dev Sources.

Expansion-shortage resource-potential analysis builds one lazy producer lookup per evaluation and shares it across stocked items and mineral budgets. It preserves positive output quantities, recipe order and the existing excluded recovery/recycle/efficient/composite producer classes. Raw identity and cycle guards still apply. Numerical budgets remain dependent on their recursion path and are not cached. The lookup expires after the evaluation, so later catalog, load or undo state cannot reuse it. This changes repeated search work only; stock accounting, acquisition alternatives, rescue conditions and check cadence are unchanged. See [equivalence regressions](../../src/simulation/resourcePotential.test.ts) and [measured comparison](../../outputs/recovery-recipe-index/README.md).

An Unknown Device materialized in an unlocked Map Node makes each funded Core tier repeatable in the planning ledger. A seed can come from accessible stock, a committed output, real in-flight cargo, an unlocked global pool or the Core already paid into the device's active cycle. The planner can also fund the first seed through ordinary unlocked recipes, retaining any missing ingredients as deficits. It never assumes free access to another Core tier. Closed sectors, layout-only devices, cosmetic cargo, inaccessible pools and Cores already paid into research do not supply reusable seeds. As with other production potential, pause and missing wiring can be repaired without a resource grant. These rules change shortage classification only; no virtual ledger stock is written into the factory. See [device recovery regressions](../../src/simulation/unknownDeviceRecovery.test.ts).

In terrain-version-one worlds, starting recovery refills only available room and never increases the saved lasting cap; legacy recovery behavior remains intact. Starting recovery can restore local mineral capacity when the next required early progression step has a demonstrated deficit, including a later recurrence before Exploration. Expansion recovery evaluates the next map bill, preserves already-paid quotes and can open a route to a relevant Golem reserve and defeat that target. Each expansion-rescued mineral is tracked to prevent repeating that rescue. The three-mineral expansion rescue sequence can award Destructive Testing.

These checks use conservative budgets and relaxed alternatives to avoid treating uncertain production as proof of a softlock. They are implementation recovery behavior, not tools for a normal-play balance run. Do not inject saves or grants to claim progression has been validated.

Sources: [Planter behavior](../../src/content/forestry.ts), [depletion](../../src/simulation/engine.ts), [regeneration](../../src/simulation/progression.ts), [progression budgets](../../src/simulation/progressionRecovery.ts), [recovery actions](../../src/simulation/expansionRescue.ts).

Coverage: [Planter supply and delivery](../../src/simulation/cornerPacing.test.ts), [progression recovery](../../src/simulation/progressionRecovery.test.ts), [Golems](../../src/simulation/resourceGolems.test.ts). See [resource use](resource-use.md), [encounters](encounters-and-obstructions.md) and the [recovery design history](../master-plan/14-expansion-solvability-and-golem-rescue.md).
