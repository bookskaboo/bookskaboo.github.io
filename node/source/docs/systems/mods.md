# Mods

The [Expedition Center](map-nodes-and-exploration.md#expedition-center-prototype) is opt-in before applying a package. A package cannot create an expedition route, change its quote or reward, or enable placement while active. An installed Center continues to supply Map Points. A smaller grid at Home retains only the queue prefix that can still earn points, including while dispatch is paused. Undo restores the prior grid and queue. The Mods compatibility notice explains this boundary.

[System index](README.md) · [Full mod authoring guide](../mods.md)

Options → Mods edits a data package for the current factory. Supported fields change existing catalogs or create custom entries based on supported behaviors. Applying a draft changes the active factory after validation; editing a draft alone does not activate it.

## Editor and review

Home and Review explain the applied-mod Research compatibility boundary, including empty packages. Category guidance covers saved terrain, new-map spawning, fixed encounters/landmarks, future shipment timing and retained stock. Lake Intakes use Pump settings under Production; the Lake itself remains a world entry. Entry lists distinguish inherited/edited entries and selected/saved presets, with explicit search and empty-preset results.

Dev Source is excluded from the editor's node lists and creation templates. Its developer behavior and existing serialized package support remain available; imported overrides still appear in the declared-change review.

Review resolves entry and reference names from the draft plus the frozen base catalog, independent of whichever factory owns the runtime catalog. Readable setting labels and quantities accompany stable technical IDs. Review draft counts each catalog override entry, default setting and saved preset once. An inactive preset is exported without applying its rules; a selected preset overrides factory defaults. Review is descriptive and does not mutate or validate a draft into activation.

The recipe flag is labeled **Recovery recipe**: it groups recipes under Waste recovery in the Recycler chooser, without an additional speed multiplier. Machine upgrades/mod processing times and fixed landmark exceptions retain their existing rules. See [efficiency](efficiency.md) and [waste](waste-and-recycling.md).

## Content and rules

The connection profile's `resourceConnections` setting controls the default extraction outlets of each finite reserve in new factories. The default is 2. Zero enables unlimited sharing and hides the associated projects. Positive values from 1 to 16 grow with purchases. Explicit socket or output-sharing overrides use their own rules. The [author guide](../mods.md#resource-connections) covers costs, caps, compatibility and validation.

The first [landmark layout](landmarks.md) applies to new standard 11×11 campaigns. Larger-map support and count scaling remain deferred; supported larger-world gameplay is unchanged. New-game eligibility permits restoring the standard layout if setup switches to a larger grid and back before generating beyond Home. Old saves never gain eligibility. World-spawn mods still generate natural contents normally, with valid placement for the selected landmark.

Applied-mod factories keep the existing Research screen and their base/mod research catalog. The new [Upgrades screen](research.md) is adopted only for unmodded factories; applied-mod pricing and character-progression support remain deliberately deferred. Existing packages, validation and loading remain supported. Removing a package adopts ordinary unmodded progression with earned IDs/payments preserved. No mod-price replacement policy is implied by that fallback.

Packages can override resource names/colors, nodes, recipes, research, world spawns, map dimensions and connection/construction timing. Custom IDs begin with `mod-`. Custom nodes inherit an available production, router, buffer or world template; a data package does not add arbitrary executable simulation behavior.

The expanded [authoring controls](../mods.md#expanded-controls) also cover built-in artwork substitution, fluid/waste classification, Bot AP stock buckets, individual material payloads, specialized production bills/rates, independent vehicle schedules, settlement/Golem/hole tuning, terrain/border/landmark distributions, research conditions/caps/node effects and disposal recipes with direct machine assignment. Numeric fields share [settings metadata](../../src/mods/modSettings.ts); strict validation rejects unknown keys, unsafe references, contradictory ranges and invalid quantities. Dev Source remains excluded. Unmodded defaults and the applied-mod character-upgrade deferral are unchanged.

Map and connection profiles are named presets, with one selected preset per category. Unspecified fields inherit defaults. Explicit socket overrides replace dynamic recipe/resource sockets only when enabled; ingredient requirements still apply.

## Applying changes

Validation checks references, fields, recipes and the factory's active content. Applying a package that would invalidate attached sockets, cable sharing, connection limits or material compatibility fails before changing the factory. Removing a mod also validates the resulting graph.

Lifecycle orchestration stays in GameEngine: constructor and replacement activate the saved catalog before normalization; Undo reactivates its restored catalog, while applyMod retains its separate validation/checkpoint, grid/layout, naming and transfer-timing sequence. The shared [stateLifecycle operations](../../src/simulation/stateLifecycle.ts) retain no catalog or factory reference. [Lifecycle sequence reference](architecture-and-simulation.md#state-and-mutation) and [comparison evidence](../../outputs/ui-lifecycle-refactor/README.md) cover replacement, package removal and Undo without changing mod compatibility rules.

Changes affect the appropriate boundary: future construction and shipments use new timing; generated reserves and existing shipments retain prior state; committed batches and paid Planter credit retain paid output. Lower capacities retain stock and wait for space rather than deleting excess. Already generated maps are not recreated when spawn rules change. Existing hole bills and damaged Golem health are retained. Material/geometry changes reject incompatible wiring, freight stock/shipments and invalid placement. Failed generation restores the factory, its original state reference/catalog and Undo history.

Grid size can change before generating another map beyond Home. Larger worlds preserve Home's coordinate and move the four corner destinations to the new boundaries. Existing factories retain generated maps and progress when returning to base rules.

Changing grid size or declared structural distribution at that early boundary regenerates opted-in terrain/borders/landmarks from the same seed with configured quotas/ranges. Existing version-zero worlds remain opted out. Accepted nondefault structural rules are saved as modLayoutSettings, independently of the active package. Layouts, encounter distribution and world size persist after removal. Dormant mod-generated landmark contents carry landmarkModContents and use current natural generation when first entered, preserving the selected landmark without reviving removed custom resource types. Crossing permissions use ordinary research. Border safety topology and fixed terrain sites remain enforced; landmarks retain the eligible standard-grid boundary.

New games also save [ground terrain](map-nodes-and-exploration.md#ground-terrain-for-new-games) for all six supported sizes. An allowed early size change regenerates exact proportional quotas, Grassland Home/corners and the four preferred diagonals using the saved encounter order. Removing a mod retains the current layout and world size; older terrain-version-zero worlds never opt in. Existing maps keep their stocks and caps. Future generated finite Forest/mineral reserves apply terrain factors after mod baseline capacities and mapResourceMultiplier, including explicit world spawns and resource variants. Badlands removes generated Forests by default; the configured terrain Forest factor can replace that rule. Explicit spawn choices still determine whether a source exists; terrain never creates one. Other custom resource items retain their baseline capacities. forestRegenMs and research compose with the map's natural Forest-rate multiplier; paid Tree Planter credit and completed Drill deposits are retained; configured bills/yields affect later work. Training keeps legacy terrain.

## Sharing and saves

The editor draft is browser-local. Text export produces editable JSON; share codes provide another validated exchange format. Imports replace the draft after validation. Apply to factory activates the package. Saves embed the entire applied package, so loading restores it independently of the latest draft or external file.

The generated system catalogs describe the unmodified base game. Use the active package and runtime state to diagnose a modded factory. Balance runs using base rules must not silently include overrides or Dev Sources.

Sources: [types and templates](../../src/mods/modTypes.ts), [catalog activation](../../src/mods/modContent.ts), [rules](../../src/mods/modRules.ts), [validation](../../src/mods/modValidation.ts), [application](../../src/mods/modRuntime.ts), [sharing](../../src/mods/modSharing.ts).

Editor: [modal and category guidance](../../src/ui/ModsModal.tsx), [entry fields](../../src/ui/ModEntryEditor.tsx), [named draft review](../../src/ui/ModsReview.tsx).

Coverage: [mods](../../src/mods/mods.test.ts), [expanded controls](../../src/mods/modExpansion.test.tsx), [text files](../../src/mods/modTextFiles.test.ts), [world grids](../../src/mods/worldGrid.test.ts), [editor review](../../src/ui/ModsReview.test.tsx). The detailed [mod guide](../mods.md) owns authoring steps, supported fields and file examples.
