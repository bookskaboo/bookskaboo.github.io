# WoW Forever Gathering Atlas

Eight self-contained static webpages. The six leveling pages cover character levels 1–60, cap zoom at 1×, and enforce a strict ±1 target-level range. The skinning/mining pages include 232 Horde views and 244 Alliance views. The cloth pages include 237 Horde views and 269 Alliance views. The combined cloth/herb/ore pages include 223 Horde views and 250 Alliance views. Two additional faction pages show outdoor ore-specific mining loops for all ten classic ore tiers.

## Mining routes

`mining-horde.html` and `mining-alliance.html` let you select Copper, Tin, Silver, Iron, Gold, Mithril, Dark Iron, Truesilver, Small Thorium, or Rich Thorium. The page draws terrain-routed outdoor ground loops, numbered checkpoints, mapped candidate veins, coarse avoid areas, and the nearest faction flight master. Connected flight paths link the ranked zone circuits; each transfer assumes the listed faction flight points are already learned. For rare Silver, Gold, and Truesilver, the recommended loop follows Tin, Iron, and Mithril routes respectively; common deposits are shown as supporting finds.

Candidate circuits rank by potential spawn positions near the terrain route, estimated riding time at the selected pace, and a selectable node-refill scenario. Forever refill rates change with population; the menu's 2, 5, 10, and 15 minute values are planning scenarios, not published timers. The relative route index is not an ore-per-hour forecast. Ride-time estimates exclude gathering, dismounts, and off-route detours. The route map remains at 1× full-zone scale. Ground paths follow the Shortest Path Forever terrain mesh; every displayed leg resolves in that mesh. Flight/transport transfers use connected faction routes. QuestieDB Forever spawn positions are possible sites, not currently active nodes. The terrain, route graph, and spawn snapshots can differ from live servers; caves, guards, elevation, and competition may still require skips. Rankings are evidence-based heuristics, not proof of a global yield optimum.

## Combined gathering clusters

`clusters-horde.html` and `clusters-alliance.html` add cloth-farming groups with at least three distinct herb sites and three distinct ore sites within 400 horizontal yards of farming-area A. Target mobs stay within a 300-yard cluster and ±1 character level. Melee preference and nearby combat warnings are retained, followed by balanced gathering density and flight proximity in the ranking.

The new pages cover every level from 5–60; levels 1–4 explicitly show no qualifying cloth group. Blue circles identify cloth targets, green triangles herbs, amber diamonds ore, and crosses nearby caster/ranged or unknown combat styles. A dashed ring shows the gathering radius. Layer toggles hide or show targets, herbs, ore and warnings; each page remembers its settings.

Herb and ore counts are distinct potential spawn positions, not concurrently active nodes. Deposit variants can share a position. Each gathering type lists its profession skill requirement separately from character level. Positions use the retained 29 November reference snapshot; herbalism skill requirements were checked against the baseline profession reference on 2 December 2026. Vertical separation, caves and obstacles can require detours.

Cloth maps have no mining proximity requirement. They prefer melee-oriented targets, then fewer nearby caster/ranged or unknown spawn positions, then approximate flight proximity. Nearby caster/ranged positions are marked with amber crosses; unknown combat styles use grey crosses. Target composition and nearby risks are reported separately, so a melee target group is not presented as a caster-free area. Inference uses cMaNGOS spell lists, EventAI actions and spell records, including explicit ranged modes; unknown behavior stays unverified. Generic ranged-damage template values alone do not establish ranged behavior.

Cloth drops come from unconditional corpse loot and resolved loot references, with at least 5% reference base chance to exclude tiny incidental drops. Quest-only drops and pickpocket loot are excluded. Cloth levels 1–4 have no verified qualifying group and show an explicit empty state with a button to the first available level (5). Rates and abilities remain community reference estimates rather than live-verified Forever behavior.

Starter zones without a mapped in-zone flight point are labelled for ground travel. Some Alliance maps at levels 1–5 are explicitly labelled skinning-only because the targets lack a qualifying nearby mining cluster; Teldrassil has no mining veins in the reference data. No mining pins or proximity claims are invented for those maps. Profession training and tools are still needed to use the targets.

Maps are ordered by character level and then approximate map proximity to the flight path. Walking approaches are described, but distances are horizontal map measurements rather than measured or live-verified walking routes. Community reference spawns may differ from current Forever servers; mining pins indicate potential spawn sites, not currently active nodes.

## Open or preview

Open `index.html` (Horde skinning), `alliance.html` (Alliance skinning), either faction cloth or cluster page, or `mining-horde.html` / `mining-alliance.html` in a current browser, or use Node.js 18 or newer:

```sh
npm run dev
```

Then open `http://127.0.0.1:4173/`. No dependency installation is required. Level and map selections are remembered in browser-local storage.

## Edit and rebuild

Edit `src/atlas.html`, `src/mining-routes.html`, faction datasets in `src/data/`, or embedded map artwork in `src/maps/`, then regenerate and build:

```sh
npm run build
```

Mining data is regenerated from the retained QuestieDB Forever object snapshot and route plans with `node ../wow-forever-maps/build-mining-routes.cjs`. It uses the terrain-checked loops in `../wow-forever-maps/mining-route-paths.json` and connected transfers in `../wow-forever-maps/mining-flight-trips.json`; regenerate those when route plans or candidate ordering changes.

Commit the updated source and all eight generated HTML pages. `src/site-shell.html` provides the navigation, standalone styles, sandbox wrapper, and local state bridge. Images and data are embedded, so deployment does not depend on the original data servers or a build service.

## GitHub Pages

This folder is intended for `bookskaboo/bookskaboo.github.io/wow-forever-atlas/`. The existing repository already has `.nojekyll`; no root file or Pages setting needs changing. When the repository’s Pages deployment includes this commit, the page is available at:

https://bookskaboo.github.io/wow-forever-atlas/

Alliance page: https://bookskaboo.github.io/wow-forever-atlas/alliance.html

Horde cloth: https://bookskaboo.github.io/wow-forever-atlas/cloth-horde.html

Alliance cloth: https://bookskaboo.github.io/wow-forever-atlas/cloth-alliance.html

Horde cloth/herb/ore clusters: https://bookskaboo.github.io/wow-forever-atlas/clusters-horde.html

Alliance cloth/herb/ore clusters: https://bookskaboo.github.io/wow-forever-atlas/clusters-alliance.html

## Sources and attribution

- [QuestieDB Forever NPC records](https://github.com/Questie/QuestieDB/blob/master/data/Forever/foreverNpcDB.lua): levels, ranks, zone membership, and faction-friendly flight masters.
- [QuestieDB Forever object records](https://github.com/Questie/QuestieDB/blob/master/data/Forever/foreverObjectDB.lua): mining spawn positions.
- [cMaNGOS Classic database](https://github.com/cmangos/classic-db): corpse cloth loot, skinning eligibility, combat AI/spells, and positional calibration.
- [cMaNGOS spell-list documentation](https://github.com/cmangos/mangos-classic/blob/master/doc/SpellLists.txt) and [EventAI definitions](https://github.com/cmangos/mangos-classic/blob/master/src/game/AI/EventAI/CreatureEventAI.h): ranged-action and explicit ranged-mode semantics used for combat inference.
- [wowforever.ninja](https://wowforever.ninja/zones/): zone map artwork and public map projection reference. Map artwork is © Blizzard Entertainment and is used as noncommercial fan reference material.
- [Herbalism baseline reference](https://wowforever.ninja/professions/herbalism/): gathering skill requirements. Herb positions are from the retained QuestieDB Forever object records; quest-only and unverified custom herb types are excluded.

Data snapshot: 29 November 2026. The application does not claim that all spawn locations or walking approaches have been live-tested. New Forever-only zones without dependable skinning records are not included. Retained data-source notices are in `notices/`; no blanket licence is asserted over third-party data or artwork.
