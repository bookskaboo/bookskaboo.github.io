# Mods

Open **Options → Mods**. Edit the factory handbook. It has survived worse authors.

## Research compatibility

Place the optional Expedition Center in an unmodded factory first. Applying a package later preserves the Center and its Map Point system. Its trip prices, scouting targets and rewards have no package editor. An Extra Map Point override does not change expeditions.

Applied packages use the retained **Research** screen and their base/custom research catalog. Character upgrades and fixed character Core bills remain unsupported for applied mods (NODE-0696). This includes a package with no overrides. **Use base-game rules in this factory** returns to ordinary **Upgrades**, preserving earned research and payments. Editing, importing or exporting a draft alone does not change the active screen or rules. The modal shows this boundary on its home and review screens.

## Create and share

1. Name the draft and optionally add an author and description.
2. Open a category and search for an entry, or choose **Create entry**. New items, recipes and research can reference one another in the same draft. New nodes inherit a supported built-in template. Map and connection entries are named presets, and each category can select one preset for the factory.
3. Use **Import base settings** inside an entry to copy its supported catalog values into the draft. **Remove this entry’s changes** or a field’s **Reset** button returns that setting to inheritance. **New from base game** starts an empty draft without changing the active factory.
4. Choose **Review** to inspect the declared changes by display name, readable setting and declared value; stable IDs remain beneath names for authoring. Ingredient/product/cost references use draft names. Each edited catalog entry, default setting and saved preset counts once in **Review draft**. Selected presets override defaults; inactive presets are exported without affecting the factory. Then choose **Apply to factory**. Applying replaces the factory’s previous package. Attached cables that would lose their sockets, become incompatible, exceed the declared connection count or lose required sharing cause an error; disconnect those cables before retrying. The factory is unchanged when application fails.
5. Open **Import / export mods** and choose **Export text file** to save an editable copy. Use **Import mod text file** to load an edited pack. You can also generate and copy a share code. Both forms of import replace the editor draft after validation. **Apply to factory** activates the imported pack.

Drafts are stored in the browser under `nodefactory.mod-draft.v1`. Closing the modal retains the draft. Loading a factory does not replace that browser draft; **Load active mod** copies the loaded factory’s package into the editor. Manual saves and autosaves embed the complete applied pack and show its name in **Save / Load**. Loading the save restores its pack even if the exported text file or editor draft has since changed.

## Editors

| Category | Supported changes |
| --- | --- |
| Resources | Names, colors, artwork, material classifications, Bot AP and shipment payloads for base/custom items |
| Production nodes | Names, descriptions, glyphs, colors, unlocks, construction and processing times, buffers, sockets and allowed recipes. Lake Intakes use Pump settings. Custom variants use a recipe machine template. |
| Logistics & storage | The same applicable fields, socket sharing and cable limits. Custom variants use a router or buffer template. |
| Obstructions & world nodes | Spawn rules, cable obstruction, footprint and reserve capacity. Edit Lakes here and Pumps under Production. Custom mineral reserves can supply a custom material. |
| Research | Names, descriptions, costs, primary/additional prerequisites, repeatability and price growth; custom costs also work through the Research Center’s shared input |
| Map nodes | Default or preset world grid size, field dimensions, new-map reserves and natural Forest regeneration time |
| Recipes | Names, ingredients, products, duration, unlocks, recovery grouping and chance products. Assign a custom recipe through the machine’s **Available recipes** field. |
| Connections & construction | Default or preset cable travel and dispatch intervals, Road dispatch and global construction time |

Dev Source is not offered in the node editors or creation templates. Existing imported packages retain their supported data, which remains visible in Review.

Numeric timing is in milliseconds. A processing-time multiplier of `0.5` halves the time; `2` doubles it. Efficiency research also applies. A node’s explicit construction time takes precedence over the global construction multiplier. Simulation checks still run every 100 ms, so very short requested intervals are bounded by the simulation cadence.

**Recovery recipe** groups the recipe under **Waste recovery** in the Recycler chooser. It adds no speed bonus: processing speed follows the operating machine’s upgrades and its mod multiplier. Rapid and Reclaimer landmarks keep their fixed timing rules. Catalog edits do not replace special landmark behaviors, fixed encounter rules or saved world-version boundaries.

Socket selectors edit the node’s static definition. Changing a socket also enables **Use explicit sockets instead of dynamic recipe / resource sockets**. Turn that setting off to resume the ordinary sockets derived from the selected recipe or resource. Importing base settings preserves normal dynamic behavior. Recipe ingredients remain required even when explicit sockets are used.

### Resource connections

In **Connections & construction**, set **Starting connections per finite resource** in the defaults or the selected preset. Blank inherits the default of two. Choose 1–16 to start at a different capacity or 0 for an unlimited star. The preview shows the standard sequence. From five onward the star shows used/limit. Lake Intakes and infinite reserves are independent. Legacy saves keep their original sharing behavior.

In **Research**, edit Resource Connections 1–3 and Resource Connection Capacity. Only the last repeats. Its ordinary bill includes every Core, starting at one each, with a 1.5× price multiplier. Edit costs, multiplier and maximum ranks to change continued play. For example, a starting value of 3 and two repeat ranks allow 8 connections after all three fixed projects and both repeats. A setting of 0 hides the projects while retaining earned progress.

For custom reserves, inherited outputs follow the same rules. Explicit socket layouts and direct output-sharing overrides replace that progression. A separate maximum cable setting can further restrict a node. Before applying or removing rules, reroute any incompatible shared cables or raw branches. Finish pending capacity payments before switching to unlimited. Changes never refill the reserve.

### World map size

In **Mods → Map nodes**, set **World map size** in the draft’s defaults or in a selected map preset. New factories start at 11×11. Choose 13×13, 15×15, 17×17, 19×19, or 21×21 for more room around Home. Apply the mod before activating your first map beyond Home. Once a map has been generated, start a new factory to choose a different size.

The factory save keeps its grid size. A pack with no explicit size uses the factory’s current grid. The four unique camps occupy the outer corners of that grid, and normal Map Point research can fund every map. Extra purchases beyond the standard grid use the existing maximum price for the current research tier. In a mod text file, set `"worldGridSize": 21` under `rules` or a map preset’s `rules`.

New factories also save their ground terrain. An allowed early size change rebuilds its proportional terrain totals and corner-linked preferences from the same seed, keeping Home and all corners Grassland. The four first diagonals retain their quadrant's preferred terrain. Removing a mod preserves the saved world size and assignment. Existing saves without terrain opt-in retain their previous generation and plain ground, including maps explored later. See [current terrain rules](systems/map-nodes-and-exploration.md#ground-terrain-for-new-games).

### Spawning and placement

Open **Obstructions & world nodes**, choose an entry, and select **Add spawn rule**. Lakes, Deep Holes, Goblin camps, Forests, and natural reserves support rules. Choose a tier range, a percentage chance per map, a count of 1–8, and where to place the center of each obstruction. The standard world has eligible tiers 1–9. A 21×21 world reaches tier 19 before its corner maps. Placement uses the world seed and checks available space, so a crowded map may place fewer than the requested count.

**Add to normal spawns** keeps the usual generation and adds this rule’s spawns. **Replace normal spawns** removes the selected entry’s usual spawns across new maps, including outside the rule’s tier range. Set the chance to 0% in replace mode to disable those spawns. Dwarven settlements, progression Golems, Home, and the four corner maps retain their normal generation. Generated maps retain their existing nodes when a rule changes.

Custom reserves use their own spawns while a rule is present. Removing the rule restores their template replacement chance. Mod packs store rules under each entry’s `worldSpawn` field. For example, this `nodes` section places up to two Lakes with centers in the northwest on 60% of new tier 3–5 maps and replaces the usual Lake schedule.

In new terrain worlds, generated Forests and finite Stone, Copper, Iron and Mythril reserves apply terrain factors after mod baseline capacities, including explicit spawns and matching templates. Badlands removes generated Forests. Terrain never adds an absent resource. Other custom materials, Lakes, infinite Golem reserves and later Drill deposits keep their current rules. The natural Forest rate composes with `forestRegenMs` and research; paid Tree Planter costs/output remain unchanged. Already generated reserves keep their saved stock and cap when you apply or remove a mod.

```json
{
  "lake": {
    "worldSpawn": { "mode": "replace", "minTier": 3, "maxTier": 5, "chance": 0.6, "count": 2, "region": "northwest" }
  }
}
```

## Applying and removing rules

Catalog edits affect the running factory and future maps/builds as appropriate. Names also update existing nodes while retaining their previous labels for restoration. Lowering a buffer or vehicle capacity retains stored items; the node waits for room before receiving or producing more. Carts, Trucks and Trains keep their combined input/output capacity rule and solid-only transport.

Resource reserve settings apply when a natural node/map is generated. Existing reserves are not refilled or rescaled. Field expansion affects current fields without moving their nodes. New build times affect future construction. New cable travel times affect future shipments; existing shipments retain their scheduled arrival. Production already committed to a mixed batch retains its paid output. Existing selected recipes remain configured when a chooser’s allowed list changes.

**Use base-game rules in this factory** restores the catalogs and rules. It retains stock, completed research, constructed nodes, generated maps and gameplay progress; it does not reverse a play session. Cable compatibility is checked on removal as well. A manual save before experimenting provides a complete factory checkpoint.

Custom content gets a stable `mod-` ID when created. A custom research project can unlock nodes and recipes that list it as a requirement. Nodes reuse supported built-in behaviors. A mod that would remove a node, selected recipe, or material still in use is rejected before it changes the factory. Retired definitions remain available to load older saves and share codes, and the editor lists active base-game content by its display name.

## Expanded controls

Open **Category settings** inside Production, Logistics & storage, or Obstructions & world nodes for category-wide controls. Map and connection controls remain under **Factory defaults** or a selected preset. Blank numeric fields inherit; **Reset** removes a declaration. All added data travels in the existing version-one package and factory saves.

| Card | Additional editable settings |
| --- | --- |
| Resources | Built-in artwork choice; fluid/waste classification; Bot AP per original stock bucket; material-specific cable payload. |
| Production nodes | Pump Water per base cycle; base/upgraded Lake Intake limits; Planter growth per paid set and ingredient bill; Drill Motor bill and deposit yield. Node editors expose physical size, cable obstruction and source dispatch/travel/payload overrides. |
| Logistics & storage | Separate Cart, Truck and Train capacities/payloads; Train freight capacity/payload gains per rank; node geometry and source connection overrides. An explicit legacy node capacity still takes precedence over the stage schedule. |
| Obstructions & world nodes | Counts of each Goblin/Dwarven settlement subtype; AP requirements; check interval; growth/shrink steps; guarded reserve refill interval/quantities; Golems of each mineral and new-Golem AP costs; new Deep Hole Stone multiplier. |
| Research | Category; automatic completion condition or paid research; requirement/completed text; encounter node types; rank cap; existing machine-efficiency rank factor; completed node speed/output/input-capacity effects. |
| Map nodes | Terrain weights, quadrant preference, terrain Forest/mineral capacity and natural Forest refill multipliers; scaled border counts/tier ranges; landmark type counts and custom placement tier range. |
| Recipes | Empty products for disposal; assign/remove supported machines directly through Available machines. The same node recipe lists are edited from either end. |
| Connections & construction | Independent Cart/Truck/Train Road dispatch; Water/Pump Coolant, waste and Tribute batch rates; ordinary payload; distance-dependent cable travel; existing construction/travel/dispatch rules. Material shipment settings opens Resource entries for individual payloads. |

### Boundaries and precedence

Changing **distribution** (terrain weights/preference, borders, encounter or landmark counts/tiers) is setup work before generating a map beyond Home. Fixed Home/corner/first-diagonal terrain remains reserved; terrain weights divide the remaining allocation. Unedited/equal default weights retain the exact original quotas. Border topology safeguards stay active, so dense requests can produce a valid subset. Landmark counts/placement apply only to eligible 11×11 campaigns. Impossible landmark layouts fail without changing the factory or its Undo history.

The save keeps the accepted generation policy as `modLayoutSettings`. Removing a package retains its authoritative terrain, borders, landmark selection and encounter distribution, including save/load and Undo. Encounter counts are placement targets; occupied eligible sites can reduce the result. Dormant landmark natural contents generated under a mod are regenerated with current rules when first entered, retaining the selected landmark; this avoids reviving removed custom content. Existing generated maps, reserve stock/caps, paid hole bills and damaged Golem health remain intact. New-Golem AP and new-hole costs affect future generation. Terrain capacity factors apply to future eligible natural reserves; natural Forest refill factors act with the active interval/research. Zero Forest factor removes generated Forests on that terrain. An explicit per-node reserve capacity replaces the generated baseline rather than multiplying it again by the global reserve setting.

Planter ingredient sets derive their sockets unless explicit sockets are enabled. A paid growth credit keeps its original amount until used; the new bill/yield applies to the next set. Drill changes affect unfinished installation; completed deposits keep their saved stock/cap. Lower buffer/vehicle capacities retain existing stock and wait for room. Research effects also retain paid batches and stock.

Resource fluid/waste flags update transport and socket families. Explicit Fluid on adds that material to FLUID sockets; Fluid off removes it. This allows opting Copper Slurry into that family while preserving the base game's existing exception by default. Vehicle/Road stock or shipments that would become fluid and incompatible attached sockets prevent application. Geometry changes must fit existing placement/cables; inherited/default geometry does not create a new restriction.

Bot AP edits affect existing/future stock in the selected original AP bucket and all its saved aliases. Aliases sharing an original bucket must declare the same value. Production recipes retain their stable output buckets; part manufacturing identities are not rewritten. Artwork selects existing vector item art, with no external image/script loading.

Completed research node effects multiply processing time once per earned rank, bounded to 0.0001–10,000 overall; capacity fields set absolute limits, with later declared effects taking precedence. The highest owned built-in efficiency rank uses its configured factor. A rank cap stops future payments without deleting earned ranks. Automatic conditions use the listed supported gameplay events and respect configured prerequisites; **Paid research** removes the automatic trigger. Existing built-in non-machine side effects remain attached to their project IDs. Character-upgrade pricing remains separately deferred under NODE-0696.

A source node's dispatch override gates successful ordinary cable launches; on Roads it replaces vehicle/global timing. An individual material payload takes precedence over source/vehicle/global ordinary payloads and uses ordinary in-flight shipments instead of a special immediate batch path. Source travel time overrides the global base; distance adds milliseconds per straight-line world unit between source and receiver. Existing shipments keep their saved deadlines. Selected connection presets override factory defaults; nonzero vehicle intervals then override Road default timing.

Controls and bounds share [numeric setting definitions](../src/mods/modSettings.ts). [Expansion regressions](../src/mods/modExpansion.test.tsx) cover real processing, payments, transport, generation boundaries, atomic rejection, stock retention, sharing and factory switching.

## Editable mod file

The exported `.node-mod.txt` file is UTF-8 JSON formatted with indentation. The file picker also accepts `.json`. A hand-written pack needs `format`, `version`, and `name`. Empty catalog sections, `author`, and `description` can be omitted. New IDs start with `mod-` and use lowercase letters, digits, and hyphens. References use IDs, so changing a display name leaves recipes and requirements connected. For example, this pack adds an item and a recipe. Assign the recipe to a machine in its **Available recipes** editor to produce the item.

```json
{
  "format": "NODE Mod Pack",
  "version": 1,
  "name": "Workshop alloy",
  "resources": {
    "mod-workshop-alloy": { "name": "Workshop Alloy", "color": "#aaffcc" }
  },
  "recipes": {
    "mod-make-workshop-alloy": {
      "name": "Make Workshop Alloy",
      "inputs": { "copper-plate": 1 },
      "outputs": { "mod-workshop-alloy": 2 },
      "cycleMs": 5000
    }
  }
}
```

Files may be up to 2 MB. The import checks the file format, references, and settings before replacing the draft. A rejected file leaves the draft available for editing. The game reads the chosen file and exports a separate download. **Import base settings** copies values into the draft, and applying a mod uses runtime overrides for that factory. The installed base definitions are read-only to the editor.

## Share codes and implementation

Share codes have the form `NODEMOD1.<base64url UTF-8 JSON>.<checksum>`. The eight-character checksum detects accidental damage; it is not a signature or proof of authorship. Spaces and line wraps can be removed during import. Codes are limited to 500,000 characters.

Version-one packages contain `version`, `name`, `author`, `description`, `resources`, `nodes`, `recipes`, `research`, `rules`, and optional `profiles`. Custom entries and declared overrides are serialized. Omitted fields inherit the installed game or the node template. Explicitly imported base values are pinned. Serialized IDs, including `command-core`, stay stable while display names such as Complex Core remain editable.

`src/mods/modValidation.ts` validates the complete package before activation, including base and custom references, numeric ranges, whole-item quantities, colors, sockets, presets, and research dependency cycles. Save import uses the same package validation.

Frozen base catalog snapshots provide the editor’s templates. `activateMod` copies the templates into the runtime catalogs and applies the saved package’s overrides there. Engines reactivate their package at simulation/state access, research and template boundaries. Mod changes invalidate the active playfield’s scene so it refreshes sockets, labels, colors and geometry.

## Verification

`src/mods/mods.test.ts` covers Unicode share-code round-trips, damaged codes, unsafe/unknown fields, invalid quantities/references, research dependency cycles, live production/yields/chance products, construction, preserved stock, shipment timing, atomic cable rejection, dynamic sockets, research pricing and ingredient delivery, Cart total capacity, saves, undo, clean base-game creation, engine switching, new-map reserves and obstruction geometry.

The browser check at `http://127.0.0.1:4180/` used a separate paused factory. It verified Options → Mods, a named draft, searching/editing Wood to Timber, review/application, code generation/copy/reimport, invalid-code feedback and the Production node editor at the default 1280 × 720 viewport. This was an interface check, not a balance run or publication.

The [current isolated modal review](../outputs/mods-review-2026-12-02/index.html) uses actual components and an autosave-disabled engine with in-memory storage. [Verification](../outputs/mods-review-2026-12-02/verification.json) records current checks and limits. [Review regressions](../src/ui/ModsReview.test.tsx) cover named references, frozen-base isolation, preset state/counting, empty-package compatibility and equal recovery-flag timing on an upgraded machine.

The [expanded controls verification](../outputs/mods-review-2026-12-02/expanded-verification.json) records NODE-0888's runtime, save, rejection, browser and sharing checks and material limits. [Expansion regressions](../src/mods/modExpansion.test.tsx) cover the new options, independently of the earlier modal refresh evidence.
